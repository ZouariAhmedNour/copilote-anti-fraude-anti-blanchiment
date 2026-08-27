package com.copilote.antifraud.backend.risk.service.impl;

import com.copilote.antifraud.backend.behavior.dto.response.BehaviorAnalysisResponseDto;
import com.copilote.antifraud.backend.behavior.service.BehaviorAnalysisService;
import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.risk.dto.response.RiskAssessmentResponseDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskFactorResponseDto;
import com.copilote.antifraud.backend.risk.entity.RiskAssessment;
import com.copilote.antifraud.backend.risk.entity.RiskFactor;
import com.copilote.antifraud.backend.risk.repository.RiskAssessmentRepository;
import com.copilote.antifraud.backend.risk.repository.RiskFactorRepository;
import com.copilote.antifraud.backend.risk.scoring.RiskScoringResult;
import com.copilote.antifraud.backend.risk.service.RiskEngineService;
import com.copilote.antifraud.backend.risk.service.RiskScoringService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Implementation of {@link RiskEngineService}.
 *
 * <p>Pipeline: the behavior module says how far from normal the transaction is,
 * the scoring service prices those deviations, and this class stores the result
 * as one assessment plus its explanation rows.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class RiskEngineServiceImpl implements RiskEngineService {

    private final BehaviorAnalysisService behaviorAnalysisService;
    private final RiskScoringService riskScoringService;
    private final RiskAssessmentRepository assessmentRepository;
    private final RiskFactorRepository factorRepository;

    @Override
    public RiskAssessmentResponseDto evaluateTransaction(Long transactionId) {
        // Throws ResourceNotFoundException when the transaction does not exist.
        BehaviorAnalysisResponseDto analysis = behaviorAnalysisService.analyzeTransaction(transactionId);
        RiskScoringResult scoring = riskScoringService.score(analysis);

        // Idempotence: reuse the existing row for this transaction, if any.
        RiskAssessment assessment = assessmentRepository.findByTransactionId(transactionId)
                .orElseGet(() -> RiskAssessment.builder().transactionId(transactionId).build());

        boolean isUpdate = assessment.getId() != null;
        if (isUpdate) {
            // Full recompute: the previous explanation must not survive.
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
        assessment.setEvaluatedAt(LocalDateTime.now());

        RiskAssessment saved = assessmentRepository.save(assessment);

        for (RiskFactor factor : scoring.getFactors()) {
            factor.setAssessment(saved);
        }
        List<RiskFactor> factors = factorRepository.saveAll(scoring.getFactors());

        log.info("Transaction {} evaluee : score {} ({}), {} facteur(s){}",
                transactionId, saved.getTotalScore(), saved.getRiskLevel(),
                factors.size(), isUpdate ? " [reevaluation]" : "");

        return toResponseDto(saved, factors);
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
