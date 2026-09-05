package com.copilote.antifraud.backend.risk.service.impl;

import com.copilote.antifraud.backend.behavior.dto.response.BehaviorAnalysisResponseDto;
import com.copilote.antifraud.backend.behavior.service.BehaviorAnalysisService;
import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.risk.dto.response.RiskAssessmentResponseDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskFactorResponseDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskScreeningResponseDto;
import com.copilote.antifraud.backend.risk.entity.RiskAssessment;
import com.copilote.antifraud.backend.risk.entity.RiskFactor;
import com.copilote.antifraud.backend.risk.enums.RiskRuleType;
import com.copilote.antifraud.backend.risk.event.AlertTriggeredEvent;
import com.copilote.antifraud.backend.risk.repository.RiskAssessmentRepository;
import com.copilote.antifraud.backend.risk.repository.RiskFactorRepository;
import com.copilote.antifraud.backend.risk.scoring.RiskScoringResult;
import com.copilote.antifraud.backend.risk.service.RiskEngineService;
import com.copilote.antifraud.backend.risk.service.RiskScoringService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

/**
 * Implementation of {@link RiskEngineService}.
 *
 * <p>Pipeline : le module behavior dit a quel point la transaction s'ecarte de
 * l'habitude, le service de scoring tarife ces ecarts et tranche l'alerte, cette
 * classe persiste le tout sous forme d'une evaluation et de ses lignes
 * d'explication.</p>
 *
 * <p><b>Limite connue de l'idempotence</b> : deux evaluations simultanees de la
 * meme transaction ne trouvent ni l'une ni l'autre de ligne existante et tentent
 * deux INSERT. La contrainte {@code uq_risk_assessment_transaction} garantit
 * qu'aucun doublon n'entre en base — mais l'appel perdant remonte une
 * {@code DataIntegrityViolationException}, donc un 500, et doit etre rejoue.
 * Acceptable ici : le screening est declenche par un analyste, pas par un flux
 * concurrent. A revoir si le moteur devient appele a l'insertion de chaque
 * transaction.</p>
 *
 * <p><b>Alerte et dossier d'investigation</b> : cette classe se contente de
 * PUBLIER un {@link AlertTriggeredEvent}. Elle ne connait pas le module
 * investigation et ne doit jamais le connaitre. Le consommateur ecoute en
 * {@code AFTER_COMMIT}, donc apres que l'evaluation est definitivement en
 * base : si l'ouverture de dossier echoue, l'evaluation reste acquise.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class RiskEngineServiceImpl implements RiskEngineService {

    /** Nombre de facteurs cites dans le verdict compact du screening. */
    private static final int TOP_FACTORS = 3;

    /** Garde-fou sur la taille de la file de supervision. */
    private static final int MAX_ALERT_PAGE = 200;

    private final BehaviorAnalysisService behaviorAnalysisService;
    private final RiskScoringService riskScoringService;
    private final RiskAssessmentRepository assessmentRepository;
    private final RiskFactorRepository factorRepository;

    /**
     * Publication de l'alerte vers les modules en aval.
     *
     * <p>{@code ApplicationEventPublisher} est fourni par Spring : aucune
     * dependance nouvelle, et surtout aucun import du module investigation
     * ici.</p>
     */
    private final ApplicationEventPublisher eventPublisher;

    @Override
    public RiskAssessmentResponseDto evaluateTransaction(Long transactionId) {
        Evaluation evaluation = evaluate(transactionId);
        return toResponseDto(evaluation.assessment(), evaluation.factors());
    }

    @Override
    public RiskScreeningResponseDto screenTransaction(Long transactionId) {
        Evaluation evaluation = evaluate(transactionId);
        RiskAssessment assessment = evaluation.assessment();

        // Les trois facteurs les plus contributifs, score de base exclu : il est
        // present sur TOUTE transaction, donc il n'explique rien.
        List<String> top = evaluation.factors().stream()
                .filter(factor -> factor.getType() != RiskRuleType.BASE_SCORE)
                .sorted(Comparator.comparingInt(RiskFactor::getPoints).reversed())
                .limit(TOP_FACTORS)
                .map(factor -> factor.getDescription() + " (" + factor.getPoints() + " pts)")
                .toList();

        return RiskScreeningResponseDto.builder()
                .transactionId(assessment.getTransactionId())
                .clientId(assessment.getClientId())
                .alertTriggered(assessment.getAlertTriggered())
                .alertReason(assessment.getAlertReason())
                .totalScore(assessment.getTotalScore())
                .riskLevel(assessment.getRiskLevel())
                .riskLevelLabel(assessment.getRiskLevel() != null ? assessment.getRiskLevel().getLabel() : null)
                .conclusive(assessment.getProfileAvailable())
                .behaviorStatus(assessment.getBehaviorStatus())
                .factorCount(assessment.getFactorCount())
                .topFactors(top)
                .evaluatedAt(assessment.getEvaluatedAt())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public RiskAssessmentResponseDto getAssessmentByTransaction(Long transactionId) {
        RiskAssessment assessment = assessmentRepository.findByTransactionId(transactionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Aucune evaluation de risque pour la transaction " + transactionId));
        return toResponseDto(assessment, factorRepository.findByAssessmentIdOrderByPointsDesc(assessment.getId()));
    }

    @Override
    @Transactional(readOnly = true)
    public List<RiskAssessmentResponseDto> getClientAssessments(Long clientId) {
        return assessmentRepository.findByClientIdOrderByEvaluatedAtDesc(clientId).stream()
                .map(assessment -> toResponseDto(assessment, List.of()))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RiskAssessmentResponseDto> getTriggeredAlerts(int limit) {
        int bounded = Math.max(1, Math.min(MAX_ALERT_PAGE, limit));
        return assessmentRepository
                .findByAlertTriggeredTrueOrderByTotalScoreDescEvaluatedAtDesc(PageRequest.of(0, bounded))
                .stream()
                .map(assessment -> toResponseDto(assessment, List.of()))
                .toList();
    }

    // ------------------------------------------------------------------
    // Pipeline partage
    // ------------------------------------------------------------------

    /** Evaluation persistee et ses facteurs, avant mise en forme. */
    private record Evaluation(RiskAssessment assessment, List<RiskFactor> factors) { }

    /**
     * Analyse, tarife, tranche et persiste. Un seul chemin d'ecriture pour
     * {@code evaluateTransaction} et {@code screenTransaction} : les deux
     * endpoints ne peuvent pas diverger dans leur decision.
     */
    private Evaluation evaluate(Long transactionId) {
        // Leve ProfileNotAvailableException si la transaction n'existe pas -> 404,
        // a condition que GlobalExceptionHandler declare le handler dedie : le
        // @ExceptionHandler(Exception.class) passe sinon devant le @ResponseStatus.
        BehaviorAnalysisResponseDto analysis = behaviorAnalysisService.analyzeTransaction(transactionId);
        RiskScoringResult scoring = riskScoringService.score(analysis);

        // Idempotence : on reutilise la ligne existante de cette transaction.
        RiskAssessment assessment = assessmentRepository.findByTransactionId(transactionId)
                .orElseGet(() -> RiskAssessment.builder().transactionId(transactionId).build());

        boolean isUpdate = assessment.getId() != null;
        if (isUpdate) {
            // Recalcul complet : l'explication precedente ne doit pas survivre,
            // sinon le total affiche ne correspondrait plus a la somme des lignes.
            factorRepository.deleteByAssessmentId(assessment.getId());
            factorRepository.flush();
        }

        assessment.setClientId(analysis.getClientId());
        assessment.setBaseScore(scoring.getBaseScore());
        assessment.setTotalScore(scoring.getTotalScore());
        assessment.setRiskLevel(scoring.getRiskLevel());
        assessment.setProfileAvailable(analysis.isProfileAvailable());
        assessment.setBehaviorStatus(analysis.getBehaviorStatus());
        assessment.setFactorCount(scoring.getFactors().size());
        assessment.setAlertTriggered(scoring.isAlertTriggered());
        assessment.setAlertReason(scoring.getAlertReason());
        assessment.setEvaluatedAt(LocalDateTime.now());

        RiskAssessment saved = assessmentRepository.save(assessment);

        for (RiskFactor factor : scoring.getFactors()) {
            factor.setAssessment(saved);
        }
        List<RiskFactor> factors = factorRepository.saveAll(scoring.getFactors());

        if (Boolean.TRUE.equals(saved.getAlertTriggered())) {
            log.info("ALERTE transaction {} (client {}) : score {} ({}), {} facteur(s){} - {}",
                    transactionId, saved.getClientId(), saved.getTotalScore(), saved.getRiskLevel(),
                    factors.size(), isUpdate ? " [reevaluation]" : "", saved.getAlertReason());

            // ----------------------------------------------------------
            // Notification des modules en aval.
            //
            // publishEvent est appele DANS la transaction, mais l'ecoute se
            // fait en AFTER_COMMIT : rien n'est notifie si cette transaction
            // finit par echouer. C'est exactement le comportement voulu — pas
            // de dossier ouvert pour une alerte qui n'a jamais existe.
            // ----------------------------------------------------------
            eventPublisher.publishEvent(new AlertTriggeredEvent(
                    saved.getId(),
                    saved.getTransactionId(),
                    saved.getClientId(),
                    saved.getTotalScore(),
                    saved.getRiskLevel(),
                    saved.getAlertReason(),
                    saved.getEvaluatedAt(),
                    isUpdate
            ));
        } else {
            log.info("Transaction {} evaluee sans alerte : score {} ({}), {} facteur(s){}",
                    transactionId, saved.getTotalScore(), saved.getRiskLevel(),
                    factors.size(), isUpdate ? " [reevaluation]" : "");
        }

        return new Evaluation(saved, factors);
    }

    // ------------------------------------------------------------------
    // Mapping manuel (sans MapStruct / mapper)
    // ------------------------------------------------------------------

    private RiskAssessmentResponseDto toResponseDto(RiskAssessment assessment, List<RiskFactor> factors) {
        return RiskAssessmentResponseDto.builder()
                .id(assessment.getId())
                .transactionId(assessment.getTransactionId())
                .clientId(assessment.getClientId())
                .baseScore(assessment.getBaseScore())
                .totalScore(assessment.getTotalScore())
                .riskLevel(assessment.getRiskLevel())
                .riskLevelLabel(assessment.getRiskLevel() != null ? assessment.getRiskLevel().getLabel() : null)
                .alertTriggered(assessment.getAlertTriggered())
                .alertReason(assessment.getAlertReason())
                .profileAvailable(assessment.getProfileAvailable())
                .behaviorStatus(assessment.getBehaviorStatus())
                .factorCount(assessment.getFactorCount())
                .evaluatedAt(assessment.getEvaluatedAt())
                .factors(factors.stream().map(this::toFactorDto).toList())
                .build();
    }

    private RiskFactorResponseDto toFactorDto(RiskFactor factor) {
        return RiskFactorResponseDto.builder()
                .id(factor.getId())
                .ruleId(factor.getRuleId())
                .type(factor.getType())
                .description(factor.getDescription())
                .points(factor.getPoints())
                .evidence(factor.getEvidence())
                .severity(factor.getSeverity())
                .build();
    }
}