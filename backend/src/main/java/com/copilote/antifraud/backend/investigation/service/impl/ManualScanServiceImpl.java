package com.copilote.antifraud.backend.investigation.service.impl;

import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.client.repository.ClientRepository;
import com.copilote.antifraud.backend.common.config.BusinessRuleException;
import com.copilote.antifraud.backend.investigation.config.InvestigationProperties;
import com.copilote.antifraud.backend.investigation.dto.request.ManualScanRequestDto;
import com.copilote.antifraud.backend.investigation.dto.response.ManualScanResponseDto;
import com.copilote.antifraud.backend.investigation.dto.response.ScannedTransactionDto;
import com.copilote.antifraud.backend.investigation.entity.InvestigationCase;
import com.copilote.antifraud.backend.investigation.enums.InvestigationStatus;
import com.copilote.antifraud.backend.investigation.port.AlertSnapshot;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseAlertRepository;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseRepository;
import com.copilote.antifraud.backend.investigation.service.InvestigationCaseService;
import com.copilote.antifraud.backend.investigation.service.ManualScanService;
import com.copilote.antifraud.backend.risk.dto.response.RiskScreeningResponseDto;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import com.copilote.antifraud.backend.risk.service.RiskEngineService;
import com.copilote.antifraud.backend.transaction.entity.Transaction;
import com.copilote.antifraud.backend.transaction.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Implementation de {@link ManualScanService}.
 *
 * <h2>Cette classe n'est PAS annotee {@code @Transactional}, et c'est le point
 * le plus important a comprendre ici</h2>
 *
 * <p>Trois raisons, chacune suffisante.</p>
 *
 * <p><b>Un.</b> {@code registerAlert} est declare en {@code REQUIRES_NEW}
 * parce qu'il est normalement appele depuis un listener {@code AFTER_COMMIT}.
 * L'appeler depuis une transaction englobante creerait une transaction
 * imbriquee par alerte, avec autant de connexions retenues simultanement — un
 * scan de cent transactions epuiserait le pool.</p>
 *
 * <p><b>Deux.</b> {@code screenTransaction} publie un
 * {@code AlertTriggeredEvent} ecoute en {@code AFTER_COMMIT}. Sous une
 * transaction englobante, ce commit n'arrive qu'a la toute fin : les cent
 * evenements partiraient d'un coup, apres la reponse HTTP, et le compte rendu
 * renvoye a l'analyste decrirait un dossier qui n'existe pas encore.</p>
 *
 * <p><b>Trois.</b> Un scan est long. Une erreur sur la quinzieme transaction
 * annulerait les quatorze evaluations precedentes, qui etaient pourtant justes
 * et couteuses. Ici chaque transaction est acquise seule.</p>
 *
 * <p>Consequence a assumer : il n'y a pas d'etat intermediaire coherent a
 * garantir, et il n'y en a pas besoin. Les compteurs du dossier sont recalcules
 * depuis les lignes de liaison a chaque rattachement, donc un scan interrompu
 * laisse un dossier exact — simplement incomplet.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ManualScanServiceImpl implements ManualScanService {

    private static final int ALERT_REASON_MAX = 500;

    private final InvestigationProperties properties;
    private final InvestigationCaseService caseService;
    private final InvestigationCaseRepository caseRepository;
    private final InvestigationCaseAlertRepository alertRepository;
    private final RiskEngineService riskEngine;
    private final TransactionRepository transactionRepository;

    /**
     * Depend du repository client uniquement pour {@code existsById}.
     *
     * <p>Le module investigation garde volontairement {@code clientId} en
     * identifiant nu pour que la PII du client ne soit pas atteignable depuis
     * l'agregat. Cette dependance ne l'entame pas : {@code existsById} ne
     * renvoie qu'un booleen. Elle evite qu'un identifiant fantaisiste ouvre un
     * dossier pointant vers un client inexistant — la cle etrangere le
     * refuserait, mais avec un 500 illisible au lieu d'un 404 clair.</p>
     */
    private final ClientRepository clientRepository;

    @Override
    public ManualScanResponseDto scanClient(Long clientId, ManualScanRequestDto request, String actor) {

        long startedAt = System.currentTimeMillis();

        if (!properties.isManualScanEnabled()) {
            throw new BusinessRuleException(
                    "Le scan manuel est desactive (investigation.manual-scan-enabled=false)");
        }
        if (!clientRepository.existsById(clientId)) {
            throw new ResourceNotFoundException("Client introuvable : " + clientId);
        }

        int limit = resolveLimit(request.getMaxTransactions());
        RiskLevel minLevel = request.getMinRiskLevel() != null
                ? request.getMinRiskLevel()
                : properties.getManualScanMinRiskLevel();

        // Etat AVANT la boucle : c'est la seule mesure fiable de « dossier neuf ».
        // Pendant le scan, le listener automatique peut ouvrir le dossier avant
        // nous, et le resultat du rattachement dirait alors « dossier existant »
        // pour un dossier que ce scan vient de faire naitre.
        boolean hadLiveCaseBefore = caseRepository
                .findByClientIdAndStatusIn(clientId, InvestigationStatus.liveStatuses())
                .isPresent();

        // Les plus recentes d'abord : c'est l'activite recente qui motive un
        // scan manuel. Un tri par montant ferait remonter de gros virements
        // anciens et deja traites.
        Page<Transaction> page = transactionRepository.findBySourceAccount_Client_Id(
                clientId,
                PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "transactionDate")));

        if (page.isEmpty()) {
            throw new BusinessRuleException(
                    "Le client " + clientId + " n'a aucune transaction emise a examiner");
        }

        log.info("Scan manuel du client {} par {} : {} transaction(s) a examiner "
                        + "(seuil {}), motif : {}",
                clientId, actor, page.getNumberOfElements(), minLevel, request.getReason());

        List<ScannedTransactionDto> outcomes = new ArrayList<>(page.getNumberOfElements());
        Long caseId = null;
        String caseReference = null;
        int retained = 0;
        int alreadyLinked = 0;

        for (Transaction transaction : page.getContent()) {
            ScanOutcome outcome = processOne(transaction, clientId, minLevel, request, actor);
            outcomes.add(outcome.dto());

            if (Boolean.TRUE.equals(outcome.dto().getRetained())) {
                retained++;
                if (Boolean.TRUE.equals(outcome.dto().getAlreadyLinked())) {
                    alreadyLinked++;
                }
                if (outcome.caseId() != null) {
                    caseId = outcome.caseId();
                    caseReference = outcome.caseReference();
                }
            }
        }

        if (retained == 0) {
            // On refuse plutot que d'ouvrir un dossier vide. Un dossier sans
            // fait generateur est un dossier qu'on ne peut pas defendre, et il
            // polluerait la file de travail de tout le monde.
            throw new BusinessRuleException(String.format(
                    "Aucune transaction suspecte parmi les %d examinees pour le client %d "
                            + "(seuil : %s). Aucun dossier n'a ete ouvert. Relance avec un "
                            + "minRiskLevel plus bas si tu veux elargir la recherche.",
                    outcomes.size(), clientId, minLevel));
        }

        // Repli : si toutes les transactions retenues etaient deja rattachees,
        // aucun outcome ne porte de caseId issu d'un rattachement neuf. On relit
        // le dossier vivant du client.
        if (caseId == null) {
            InvestigationCase live = caseRepository
                    .findByClientIdAndStatusIn(clientId, InvestigationStatus.liveStatuses())
                    .orElseThrow(() -> new BusinessRuleException(
                            "Incoherence : " + "des transactions ont ete retenues pour le client "
                                    + clientId + " mais aucun dossier vivant n'est visible. "
                                    + "Les transactions retenues sont probablement rattachees a "
                                    + "un dossier deja cloture."));
            caseId = live.getId();
            caseReference = live.getReference();
        }

        int newlyLinked = retained - alreadyLinked;
        boolean caseCreated = !hadLiveCaseBefore;
        long total = transactionRepository
                .findBySourceAccount_Client_Id(clientId, PageRequest.of(0, 1))
                .getTotalElements();
        long duration = System.currentTimeMillis() - startedAt;

        // Le plus risque d'abord, pour que l'analyste lise d'abord ce qui compte.
        outcomes.sort(Comparator.comparing(
                ScannedTransactionDto::getRiskScore,
                Comparator.nullsLast(Comparator.reverseOrder())));

        log.info("Scan manuel du client {} termine en {} ms : {} retenue(s) sur {} "
                        + "({} nouvelle(s)), dossier {}{}",
                clientId, duration, retained, outcomes.size(), newlyLinked, caseReference,
                caseCreated ? " (OUVERT par ce scan)" : "");

        return ManualScanResponseDto.builder()
                .caseId(caseId)
                .caseReference(caseReference)
                .clientId(clientId)
                .caseCreated(caseCreated)
                .transactionsExamined(outcomes.size())
                .transactionsRetained(retained)
                .alreadyLinked(alreadyLinked)
                .newlyLinked(newlyLinked)
                .truncated(total > outcomes.size())
                .clientTransactionCount(total)
                .durationMs(duration)
                .summary(buildSummary(retained, outcomes.size(), newlyLinked,
                        caseCreated, caseReference, total))
                .transactions(outcomes)
                .build();
    }

    // ==================================================================
    // Traitement d'une transaction
    // ==================================================================

    /** Ce qu'a produit l'examen d'une transaction. */
    private record ScanOutcome(ScannedTransactionDto dto, Long caseId, String caseReference) { }

    /**
     * Examine une transaction et la rattache si elle est suspecte.
     *
     * <p>Aucune exception ne sort d'ici : une transaction dont l'evaluation
     * echoue est marquee comme ecartee avec la cause, et le scan continue. Sur
     * une operation de cent evaluations, laisser une donnee aberrante isolee
     * annuler tout le travail serait le pire des comportements — d'autant que
     * l'analyste n'aurait aucun moyen de savoir laquelle.</p>
     */
    private ScanOutcome processOne(Transaction transaction, Long clientId, RiskLevel minLevel,
                                   ManualScanRequestDto request, String actor) {

        Long transactionId = transaction.getId();

        // Constate AVANT le screening : celui-ci peut declencher une alerte, dont
        // le listener creera la liaison. Interroger apres ne distinguerait plus
        // « deja au dossier » de « rattachee par ce scan a l'instant ».
        boolean wasLinked = alertRepository.existsByTransactionId(transactionId);

        RiskScreeningResponseDto screening;
        try {
            screening = riskEngine.screenTransaction(transactionId);
        } catch (RuntimeException ex) {
            log.warn("Scan du client {} : evaluation de la transaction {} impossible, ecartee",
                    clientId, transactionId, ex);
            return new ScanOutcome(ScannedTransactionDto.builder()
                    .transactionId(transactionId)
                    .transactionReference(transaction.getReference())
                    .retained(false)
                    .alreadyLinked(wasLinked)
                    .outcome("Ecartee : evaluation impossible (" + shortCause(ex) + ")")
                    .build(), null, null);
        }

        boolean triggered = Boolean.TRUE.equals(screening.getAlertTriggered());
        boolean reachesLevel = rank(screening.getRiskLevel()) >= rank(minLevel);
        boolean suspicious = triggered || reachesLevel;

        ScannedTransactionDto.ScannedTransactionDtoBuilder dto = ScannedTransactionDto.builder()
                .transactionId(transactionId)
                .transactionReference(transaction.getReference())
                .riskScore(screening.getTotalScore())
                .riskLevel(screening.getRiskLevel())
                .alertTriggered(triggered)
                .conclusive(screening.getConclusive())
                .alreadyLinked(wasLinked);

        if (!suspicious) {
            return new ScanOutcome(dto
                    .retained(false)
                    .outcome(String.format("Ecartee : %s (%d/100), sous le seuil %s",
                            label(screening.getRiskLevel()),
                            screening.getTotalScore() == null ? 0 : screening.getTotalScore(),
                            minLevel))
                    .build(), null, null);
        }

        AlertSnapshot snapshot = new AlertSnapshot(
                null,                                   // pas d'alerte formelle : voir buildReason
                transactionId,
                clientId,
                screening.getTotalScore(),
                screening.getRiskLevel(),
                buildReason(screening, triggered, actor, request.getReason()),
                screening.getEvaluatedAt() != null
                        ? screening.getEvaluatedAt()
                        : transaction.getTransactionDate());

        try {
            InvestigationCaseService.RegistrationOutcome registration =
                    caseService.registerAlert(snapshot);

            return new ScanOutcome(dto
                    .retained(true)
                    .outcome(wasLinked
                            ? "Deja au dossier : score rafraichi"
                            : (triggered
                            ? "Retenue : alerte declenchee par le moteur"
                            : "Retenue : " + label(screening.getRiskLevel())
                            + " atteint le seuil du scan"))
                    .build(), registration.caseId(), registration.reference());

        } catch (RuntimeException ex) {
            // Cas typique : course avec le listener automatique sur l'ouverture
            // du dossier, rejetee par uq_investigation_case_open_client. La
            // transaction suivante trouvera le dossier ouvert par l'autre.
            log.warn("Scan du client {} : rattachement de la transaction {} echoue, "
                            + "elle reste visible dans la file du module risk",
                    clientId, transactionId, ex);
            return new ScanOutcome(dto
                    .retained(false)
                    .outcome("Suspecte mais NON rattachee : " + shortCause(ex))
                    .build(), null, null);
        }
    }

    // ==================================================================
    // Utilitaires
    // ==================================================================

    /**
     * Motif de rattachement, prefixe quand le moteur n'avait PAS alerte.
     *
     * <p>Cette distinction est la seule chose qui permettra, dans six mois, de
     * relire un dossier et de savoir ce qui a ete detecte par le systeme et ce
     * qui a ete peche a la main. Sans le prefixe, les deux se confondent, et le
     * dossier laisse croire a plus de detections automatiques qu'il n'y en a
     * eu — exactement le genre d'ambiguite qui se retourne contre la banque en
     * controle.</p>
     */
    private String buildReason(RiskScreeningResponseDto screening, boolean triggered,
                               String actor, String motive) {

        String engineReason = screening.getAlertReason() != null
                ? screening.getAlertReason()
                : String.format("Score %d/100 classe %s.",
                screening.getTotalScore() == null ? 0 : screening.getTotalScore(),
                label(screening.getRiskLevel()));

        if (triggered) {
            return truncate(engineReason);
        }
        return truncate(String.format("[SCAN MANUEL par %s : %s] %s", actor, motive, engineReason));
    }

    /** {@code alert_reason} est plafonne a 500 caracteres en base. */
    private String truncate(String value) {
        if (value == null || value.length() <= ALERT_REASON_MAX) {
            return value;
        }
        return value.substring(0, ALERT_REASON_MAX - 3) + "...";
    }

    private int resolveLimit(Integer requested) {
        int max = properties.getManualScanMaxTransactions();
        if (requested == null) {
            return max;
        }
        // Ramene au plafond sans erreur : le front n'a pas a connaitre la limite
        // du serveur pour emettre une requete valide.
        return Math.min(requested, max);
    }

    /**
     * Rang de gravite, par {@code switch} explicite et non par {@code ordinal()}.
     *
     * <p>{@code ordinal()} donnerait aujourd'hui le meme resultat, mais le jour
     * ou quelqu'un insere un niveau au milieu de {@link RiskLevel}, le filtre du
     * scan changerait de comportement sans qu'aucun test ne le signale. Un
     * {@code switch} exhaustif, lui, ne compilera plus.</p>
     */
    private int rank(RiskLevel level) {
        if (level == null) {
            return 0;
        }
        return switch (level) {
            case NORMAL -> 0;
            case MEDIUM -> 1;
            case HIGH -> 2;
            case CRITICAL -> 3;
        };
    }

    private String label(RiskLevel level) {
        return level == null ? "NON EVALUE" : level.getLabel();
    }

    /** Cause courte et sans trace technique : le compte rendu part au front. */
    private String shortCause(RuntimeException ex) {
        String message = ex.getMessage();
        if (message == null || message.isBlank()) {
            return ex.getClass().getSimpleName();
        }
        return message.length() > 120 ? message.substring(0, 117) + "..." : message;
    }

    private String buildSummary(int retained, int examined, int newlyLinked,
                                boolean caseCreated, String reference, long total) {
        StringBuilder sb = new StringBuilder();
        sb.append(retained).append(retained > 1 ? " transactions suspectes" : " transaction suspecte")
                .append(" sur ").append(examined).append(" examinee")
                .append(examined > 1 ? "s" : "").append(". ");

        if (newlyLinked == 0) {
            sb.append("Aucune nouvelle liaison : tout etait deja au dossier ")
                    .append(reference).append(". ");
        } else {
            sb.append(newlyLinked).append(newlyLinked > 1
                            ? " nouvelles liaisons dans le dossier "
                            : " nouvelle liaison dans le dossier ")
                    .append(reference).append(caseCreated ? ", ouvert par ce scan. " : ". ");
        }

        if (total > examined) {
            sb.append("Attention : le client a ").append(total)
                    .append(" transactions au total, l'examen s'est arrete au plafond de ")
                    .append(examined).append(".");
        }
        return sb.toString().trim();
    }
}