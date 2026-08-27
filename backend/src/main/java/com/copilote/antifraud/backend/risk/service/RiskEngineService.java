package com.copilote.antifraud.backend.risk.service;

import com.copilote.antifraud.backend.risk.dto.response.RiskAssessmentResponseDto;

import java.util.List;

/**
 * Orchestration of the risk engine: analyze, score, persist, explain.
 *
 * <p>The engine is the only entry point that writes assessments. It delegates
 * detection to the behavior module and pricing to {@link RiskScoringService},
 * keeping each responsibility in one place.</p>
 */
public interface RiskEngineService {

    /**
     * Scores a transaction and stores the outcome.
     *
     * <p><b>Idempotent</b>: calling it twice on the same transaction updates the
     * existing assessment and replaces its factors instead of creating a
     * duplicate (report section 17).</p>
     *
     * @param transactionId transaction to score
     * @return the persisted assessment with its factors
     */
    RiskAssessmentResponseDto evaluateTransaction(Long transactionId);

    /**
     * Reads a previously stored assessment.
     *
     * @param transactionId scored transaction
     * @return the assessment with its factors
     */
    RiskAssessmentResponseDto getAssessmentByTransaction(Long transactionId);

    /**
     * A client's scoring history, most recent first.
     *
     * @param clientId owner of the source accounts
     * @return assessments without their factors, for list views
     */
    List<RiskAssessmentResponseDto> getClientAssessments(Long clientId);
}
