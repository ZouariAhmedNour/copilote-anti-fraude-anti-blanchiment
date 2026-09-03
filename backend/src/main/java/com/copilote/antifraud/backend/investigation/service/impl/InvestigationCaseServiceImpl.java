package com.copilote.antifraud.backend.investigation.service.impl;

import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.common.config.BusinessRuleException;
import com.copilote.antifraud.backend.investigation.config.InvestigationProperties;
import com.copilote.antifraud.backend.investigation.dto.request.AlertVerdictRequestDto;
import com.copilote.antifraud.backend.investigation.dto.request.CaseAssignRequestDto;
import com.copilote.antifraud.backend.investigation.dto.request.CaseStatusUpdateRequestDto;
import com.copilote.antifraud.backend.investigation.dto.response.CaseAlertResponseDto;
import com.copilote.antifraud.backend.investigation.dto.response.InvestigationCaseResponseDto;
import com.copilote.antifraud.backend.investigation.dto.response.InvestigationCaseSummaryDto;
import com.copilote.antifraud.backend.investigation.dto.response.VerdictCountDto;
import com.copilote.antifraud.backend.investigation.entity.InvestigationCase;
import com.copilote.antifraud.backend.investigation.entity.InvestigationCaseAlert;
import com.copilote.antifraud.backend.investigation.enums.AlertVerdict;
import com.copilote.antifraud.backend.investigation.enums.InvestigationPriority;
import com.copilote.antifraud.backend.investigation.enums.InvestigationStatus;
import com.copilote.antifraud.backend.investigation.port.AlertSnapshot;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseAlertRepository;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseRepository;
import com.copilote.antifraud.backend.investigation.repository.InvestigationMessageRepository;
import com.copilote.antifraud.backend.investigation.repository.projection.CaseAlertDetail;
import com.copilote.antifraud.backend.investigation.repository.projection.CaseAlertAggregate;
import com.copilote.antifraud.backend.investigation.repository.projection.VerdictCount;
import com.copilote.antifraud.backend.investigation.service.InvestigationCaseService;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

/**
 * Implementation de {@link InvestigationCaseService}.
 *
 * <h2>Invariant central</h2>
 * <p>Les compteurs denormalises du dossier ({@code alertCount},
 * {@code totalAmount}, {@code maxRiskScore}, bornes d'activite) sont TOUJOURS
 * RECALCULES a partir des lignes de liaison, jamais incrementes. Un increment
 * se desynchronise au premier rejeu de screening, et l'ecart est indetectable :
 * le dossier afficherait sept alertes pour cinq lignes reelles, sans qu'aucune
 * erreur ne soit levee. Le cout d'une agregation sur un index par
 * {@code case_id} est negligeable devant ce risque.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class InvestigationCaseServiceImpl implements InvestigationCaseService {

    private static final DateTimeFormatter TITLE_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final InvestigationProperties properties;
    private final InvestigationCaseRepository caseRepository;
    private final InvestigationCaseAlertRepository alertRepository;
    private final InvestigationMessageRepository messageRepository;

    // ==================================================================
    // Rattachement automatique
    // ==================================================================

    /**
     * {@code REQUIRES_NEW} : appele depuis un listener {@code AFTER_COMMIT}, ou
     * la transaction du moteur de scoring est deja terminee. Sans cette
     * propagation, il n'y aurait aucune transaction active et l'ecriture
     * echouerait. C'est aussi ce qui donne au listener une transaction NEUVE a
     * chaque tentative de rejeu — indispensable sous PostgreSQL, ou une
     * violation de contrainte avorte la transaction en cours.
     */
    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public RegistrationOutcome registerAlert(AlertSnapshot alert) {

        if (alert.transactionId() == null || alert.clientId() == null) {
            throw new BusinessRuleException(
                    "Alerte inexploitable : transactionId et clientId sont obligatoires");
        }

        // ---- Chemin 1 : rejeu. La transaction est deja rattachee.
        Optional<InvestigationCaseAlert> existing =
                alertRepository.findByTransactionId(alert.transactionId());

        if (existing.isPresent()) {
            InvestigationCaseAlert link = existing.get();

            // On rafraichit le score fige : une reevaluation apres retarification
            // des regles doit se voir dans le dossier. En revanche on NE rouvre
            // PAS un dossier clos et on ne cree pas de seconde liaison —
            // l'analyste a tranche, un recalcul n'annule pas sa decision.
            link.setRiskScore(alert.riskScore());
            link.setRiskLevel(alert.riskLevel());
            link.setAlertReason(alert.reason());
            if (link.getAlertId() == null && alert.alertId() != null) {
                link.setAlertId(alert.alertId());
            }
            alertRepository.save(link);

            InvestigationCase kase = requireCase(link.getCaseId());
            refreshCounters(kase);
            return new RegistrationOutcome(kase.getId(), kase.getReference(), false, false);
        }

        // ---- Chemin 2 et 3 : dossier vivant existant, ou ouverture.
        //
        // lockLiveCaseByClient pose un FOR UPDATE : deux alertes simultanees du
        // meme client se serialisent au lieu de tenter deux INSERT. Le verrou ne
        // protege que des lignes EXISTANTES, donc pas la toute premiere
        // ouverture — ce cas residuel reste couvert par l'index unique partiel,
        // et le listener rejoue.
        Optional<InvestigationCase> live = caseRepository.lockLiveCaseByClient(alert.clientId());

        boolean created = live.isEmpty();
        InvestigationCase kase = live.orElseGet(() -> openCase(alert));

        InvestigationCaseAlert link = InvestigationCaseAlert.builder()
                .caseId(kase.getId())
                .alertId(alert.alertId())
                .transactionId(alert.transactionId())
                .riskScore(alert.riskScore())
                .riskLevel(alert.riskLevel())
                .alertReason(alert.reason())
                .verdict(AlertVerdict.PENDING)
                .linkedAt(LocalDateTime.now())
                .build();
        alertRepository.save(link);

        refreshCounters(kase);

        return new RegistrationOutcome(kase.getId(), kase.getReference(), created, true);
    }

    /**
     * Ouvre un dossier neuf.
     *
     * <p>L'intitule ne mentionne volontairement ni le nombre d'alertes — il
     * changerait des la suivante — ni le nom du client. Le front substitue le
     * nom a partir de {@code clientId} ; le titre stocke reste pseudonymise, ce
     * qui evite qu'une PII se retrouve recopiee dans un champ libre que
     * personne ne surveille.</p>
     */
    private InvestigationCase openCase(AlertSnapshot alert) {
        LocalDateTime detectedAt = alert.triggeredAt() != null ? alert.triggeredAt() : LocalDateTime.now();

        InvestigationCase kase = InvestigationCase.builder()
                .reference(nextReference())
                .clientId(alert.clientId())
                .status(InvestigationStatus.OPEN)
                .priority(InvestigationPriority.fromRiskLevel(alert.riskLevel()))
                .title("Client #" + alert.clientId() + " - activite suspecte du "
                        + detectedAt.format(TITLE_DATE))
                .alertCount(0)
                .totalAmount(BigDecimal.ZERO)
                .maxRiskScore(0)
                .openedAt(LocalDateTime.now())
                .build();

        return caseRepository.save(kase);
    }

    /** {@code INV-2026-000042}. Sequence dediee : voir le repository. */
    private String nextReference() {
        Long sequence = caseRepository.nextReferenceSequence();
        return String.format("INV-%d-%06d", LocalDate.now().getYear(), sequence);
    }

    /**
     * Recalcule les compteurs du dossier depuis ses lignes de liaison.
     *
     * <p>La priorite passe par {@link InvestigationPriority#max} : elle ne peut
     * que monter. Une alerte MEDIUM qui arrive apres une CRITICAL ne doit pas
     * faire retomber le dossier au vu de l'analyste.</p>
     */
    private void refreshCounters(InvestigationCase kase) {
        CaseAlertAggregate aggregate = alertRepository.aggregateByCaseId(kase.getId());

        long count = aggregate == null || aggregate.getAlertCount() == null ? 0L : aggregate.getAlertCount();
        kase.setAlertCount((int) count);
        kase.setTotalAmount(aggregate == null || aggregate.getTotalAmount() == null
                ? BigDecimal.ZERO : aggregate.getTotalAmount());
        kase.setMaxRiskScore(aggregate == null || aggregate.getMaxRiskScore() == null
                ? 0 : aggregate.getMaxRiskScore());
        kase.setFirstAlertAt(aggregate == null ? null : aggregate.getFirstActivityAt());
        kase.setLastAlertAt(aggregate == null ? null : aggregate.getLastActivityAt());

        // Niveau le plus grave. On NE fait PAS max(riskLevel) : le niveau est
        // stocke en VARCHAR, donc un max SQL renverrait le maximum alphabetique
        // et placerait NORMAL devant CRITICAL. On trie sur le score entier.
        List<RiskLevel> top = alertRepository.findLevelsByScoreDesc(kase.getId(), PageRequest.of(0, 1));
        RiskLevel worst = top.isEmpty() ? null : top.get(0);
        kase.setMaxRiskLevel(worst);
        kase.setPriority(InvestigationPriority.max(
                kase.getPriority(), InvestigationPriority.fromRiskLevel(worst)));

        caseRepository.save(kase);
    }

    // ==================================================================
    // Lecture
    // ==================================================================

    @Override
    @Transactional(readOnly = true)
    public InvestigationCaseResponseDto getCase(Long caseId) {
        return toDetailDto(requireCase(caseId));
    }

    @Override
    @Transactional(readOnly = true)
    public InvestigationCaseResponseDto getCaseByReference(String reference) {
        InvestigationCase kase = caseRepository.findByReference(reference)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Aucun dossier d'investigation portant la reference " + reference));
        return toDetailDto(kase);
    }

    @Override
    @Transactional(readOnly = true)
    public List<InvestigationCaseSummaryDto> getQueue(int limit) {
        int bounded = Math.max(1, Math.min(properties.getCaseListMaxSize(), limit));
        return caseRepository
                .findByStatusInOrderByMaxRiskScoreDescLastAlertAtDesc(
                        InvestigationStatus.liveStatuses(), PageRequest.of(0, bounded))
                .stream()
                .map(this::toSummaryDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<InvestigationCaseSummaryDto> getClientCases(Long clientId) {
        return caseRepository.findByClientIdOrderByOpenedAtDesc(clientId).stream()
                .map(this::toSummaryDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<InvestigationCaseSummaryDto> getAssignedTo(String username) {
        return caseRepository
                .findByAssignedToAndStatusInOrderByMaxRiskScoreDesc(
                        username, InvestigationStatus.liveStatuses())
                .stream()
                .map(this::toSummaryDto)
                .toList();
    }

    // ==================================================================
    // Ecriture par l'analyste
    // ==================================================================

    @Override
    public InvestigationCaseResponseDto assign(Long caseId, CaseAssignRequestDto request, String actor) {
        InvestigationCase kase = requireCase(caseId);

        if (!kase.isLive()) {
            throw new BusinessRuleException(
                    "Le dossier " + kase.getReference() + " est cloture : il ne peut plus etre affecte");
        }

        kase.setAssignedTo(request.getAssignee());

        // Prise en charge implicite : un dossier affecte n'est plus « personne ne
        // s'en occupe ». Evite a l'analyste un second clic dont il oubliera la
        // moitie du temps, et garde la file OPEN egale a ce qui attend vraiment.
        if (kase.getStatus() == InvestigationStatus.OPEN) {
            kase.setStatus(InvestigationStatus.IN_REVIEW);
        }

        caseRepository.save(kase);
        log.info("Dossier {} affecte a {} par {}", kase.getReference(), request.getAssignee(), actor);
        return toDetailDto(kase);
    }

    @Override
    public InvestigationCaseResponseDto updateStatus(Long caseId,
                                                     CaseStatusUpdateRequestDto request,
                                                     String actor) {
        InvestigationCase kase = requireCase(caseId);
        InvestigationStatus target = request.getStatus();

        if (target == kase.getStatus()) {
            throw new BusinessRuleException(
                    "Le dossier " + kase.getReference() + " est deja au statut " + target.getLabel());
        }

        boolean closing = target.isTerminal();
        boolean reopening = kase.getStatus().isTerminal() && !closing;

        if (closing) {
            if (properties.isRequireResolutionOnClose()
                    && (request.getResolution() == null || request.getResolution().isBlank())) {
                throw new BusinessRuleException(
                        "Une conclusion redigee est obligatoire pour cloturer un dossier");
            }
            // Signaler sans bloquer : un dossier peut legitimement etre clos
            // alors qu'une alerte mineure n'a pas ete qualifiee une par une.
            long pending = alertRepository.countVerdictsByCaseId(caseId).stream()
                    .filter(count -> count.getVerdict() == AlertVerdict.PENDING)
                    .mapToLong(VerdictCount::getTotal)
                    .sum();
            if (pending > 0) {
                log.warn("Dossier {} cloture par {} avec {} alerte(s) encore a qualifier",
                        kase.getReference(), actor, pending);
            }
            kase.setClosedAt(LocalDateTime.now());
            kase.setResolution(request.getResolution());
        }

        if (reopening) {
            // ck_investigation_case_closed_at interdit qu'un dossier vivant porte
            // une date de cloture : la remise a null n'est pas cosmetique.
            kase.setClosedAt(null);

            // Et uq_investigation_case_open_client interdit deux dossiers vivants
            // pour le meme client. Sans ce controle, la reouverture partirait en
            // DataIntegrityViolationException donc en 500, au lieu d'un message
            // que l'analyste peut comprendre.
            caseRepository.findByClientIdAndStatusIn(
                            kase.getClientId(), InvestigationStatus.liveStatuses())
                    .filter(other -> !other.getId().equals(kase.getId()))
                    .ifPresent(other -> {
                        throw new BusinessRuleException(
                                "Impossible de reouvrir " + kase.getReference()
                                        + " : le client a deja un dossier en cours ("
                                        + other.getReference() + "). Cloturez-le d'abord.");
                    });
        }

        InvestigationStatus previous = kase.getStatus();
        kase.setStatus(target);

        if (!closing && request.getResolution() != null && !request.getResolution().isBlank()) {
            kase.setResolution(request.getResolution());
        }

        caseRepository.save(kase);
        log.info("Dossier {} : {} -> {} par {}",
                kase.getReference(), previous, target, actor);
        return toDetailDto(kase);
    }

    @Override
    public CaseAlertResponseDto setVerdict(Long caseId, Long linkId,
                                           AlertVerdictRequestDto request, String actor) {
        InvestigationCase kase = requireCase(caseId);

        InvestigationCaseAlert link = alertRepository.findById(linkId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Aucune alerte rattachee portant l'identifiant " + linkId));

        // Controle d'appartenance et non simple lecture par id : sans lui, un
        // appel sur /cases/7/alerts/999/verdict modifierait une alerte du dossier
        // 12. Le chemin d'URL doit etre coherent, pas seulement bien forme.
        if (!link.getCaseId().equals(caseId)) {
            throw new ResourceNotFoundException(
                    "L'alerte " + linkId + " n'appartient pas au dossier " + kase.getReference());
        }

        link.setVerdict(request.getVerdict());
        link.setVerdictNote(request.getNote());
        link.setVerdictBy(actor);
        link.setVerdictAt(LocalDateTime.now());
        alertRepository.save(link);

        log.info("Dossier {} : verdict {} pose sur la transaction {} par {}",
                kase.getReference(), request.getVerdict(), link.getTransactionId(), actor);

        // Le dossier lui-meme n'est pas touche : un verdict ne change ni le
        // score ni les bornes d'activite. On evite un save inutile qui ferait
        // bouger updated_at sans raison.
        return toAlertDto(link);
    }

    // ==================================================================
    // Helpers
    // ==================================================================

    private InvestigationCase requireCase(Long caseId) {
        return caseRepository.findById(caseId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Aucun dossier d'investigation portant l'identifiant " + caseId));
    }

    // ------------------------------------------------------------------
    // Mapping manuel (sans MapStruct / mapper)
    // ------------------------------------------------------------------

    private InvestigationCaseSummaryDto toSummaryDto(InvestigationCase kase) {
        return InvestigationCaseSummaryDto.builder()
                .id(kase.getId())
                .reference(kase.getReference())
                .clientId(kase.getClientId())
                .status(kase.getStatus())
                .statusLabel(kase.getStatus() != null ? kase.getStatus().getLabel() : null)
                .priority(kase.getPriority())
                .priorityLabel(kase.getPriority() != null ? kase.getPriority().getLabel() : null)
                .title(kase.getTitle())
                .alertCount(kase.getAlertCount())
                .totalAmount(kase.getTotalAmount())
                .maxRiskScore(kase.getMaxRiskScore())
                .maxRiskLevel(kase.getMaxRiskLevel())
                .maxRiskLevelLabel(kase.getMaxRiskLevel() != null ? kase.getMaxRiskLevel().getLabel() : null)
                .firstAlertAt(kase.getFirstAlertAt())
                .lastAlertAt(kase.getLastAlertAt())
                .assignedTo(kase.getAssignedTo())
                .openedAt(kase.getOpenedAt())
                .updatedAt(kase.getUpdatedAt())
                .build();
    }

    private InvestigationCaseResponseDto toDetailDto(InvestigationCase kase) {

        List<CaseAlertResponseDto> alerts = alertRepository.findDetailsByCaseId(kase.getId()).stream()
                .map(this::toAlertDto)
                .toList();

        List<VerdictCountDto> counts = alertRepository.countVerdictsByCaseId(kase.getId()).stream()
                .map(count -> VerdictCountDto.builder()
                        .verdict(count.getVerdict())
                        .verdictLabel(count.getVerdict() != null ? count.getVerdict().getLabel() : null)
                        .total(count.getTotal())
                        .build())
                .toList();

        return InvestigationCaseResponseDto.builder()
                .id(kase.getId())
                .reference(kase.getReference())
                .clientId(kase.getClientId())
                .status(kase.getStatus())
                .statusLabel(kase.getStatus() != null ? kase.getStatus().getLabel() : null)
                .priority(kase.getPriority())
                .priorityLabel(kase.getPriority() != null ? kase.getPriority().getLabel() : null)
                .title(kase.getTitle())
                .alertCount(kase.getAlertCount())
                .totalAmount(kase.getTotalAmount())
                .maxRiskScore(kase.getMaxRiskScore())
                .maxRiskLevel(kase.getMaxRiskLevel())
                .maxRiskLevelLabel(kase.getMaxRiskLevel() != null ? kase.getMaxRiskLevel().getLabel() : null)
                .firstAlertAt(kase.getFirstAlertAt())
                .lastAlertAt(kase.getLastAlertAt())
                .assignedTo(kase.getAssignedTo())
                .resolution(kase.getResolution())
                .openedAt(kase.getOpenedAt())
                .closedAt(kase.getClosedAt())
                .updatedAt(kase.getUpdatedAt())
                .alerts(alerts)
                .verdictCounts(counts)
                .copilotMessageCount(messageRepository.countByCaseId(kase.getId()))
                .build();
    }

    /** Depuis la projection jointe : le chemin de lecture normal. */
    private CaseAlertResponseDto toAlertDto(CaseAlertDetail detail) {
        return CaseAlertResponseDto.builder()
                .id(detail.getLinkId())
                .alertId(detail.getAlertId())
                .transactionId(detail.getTransactionId())
                .transactionReference(detail.getTransactionReference())
                .riskScore(detail.getRiskScore())
                .riskLevel(detail.getRiskLevel())
                .riskLevelLabel(detail.getRiskLevel() != null ? detail.getRiskLevel().getLabel() : null)
                .alertReason(detail.getAlertReason())
                .amount(detail.getAmount())
                .currency(detail.getCurrency())
                .transactionDate(detail.getTransactionDate())
                .motif(detail.getMotif())
                .newBeneficiary(detail.getNewBeneficiary())
                .newCountry(detail.getNewCountry())
                .beneficiaryId(detail.getBeneficiaryId())
                .beneficiaryName(detail.getBeneficiaryName())
                .beneficiaryCountry(detail.getBeneficiaryCountry())
                .verdict(detail.getVerdict())
                .verdictLabel(detail.getVerdict() != null ? detail.getVerdict().getLabel() : null)
                .verdictNote(detail.getVerdictNote())
                .verdictBy(detail.getVerdictBy())
                .verdictAt(detail.getVerdictAt())
                .linkedAt(detail.getLinkedAt())
                .build();
    }

    /**
     * Depuis l'entite seule, apres une ecriture de verdict.
     *
     * <p>Les champs de la transaction restent nuls ici, volontairement : relire
     * la projection couterait une requete pour des donnees que le front possede
     * deja dans sa ligne. Le contrat est documente cote controller.</p>
     */
    private CaseAlertResponseDto toAlertDto(InvestigationCaseAlert link) {
        return CaseAlertResponseDto.builder()
                .id(link.getId())
                .alertId(link.getAlertId())
                .transactionId(link.getTransactionId())
                .riskScore(link.getRiskScore())
                .riskLevel(link.getRiskLevel())
                .riskLevelLabel(link.getRiskLevel() != null ? link.getRiskLevel().getLabel() : null)
                .alertReason(link.getAlertReason())
                .verdict(link.getVerdict())
                .verdictLabel(link.getVerdict() != null ? link.getVerdict().getLabel() : null)
                .verdictNote(link.getVerdictNote())
                .verdictBy(link.getVerdictBy())
                .verdictAt(link.getVerdictAt())
                .linkedAt(link.getLinkedAt())
                .build();
    }
}
