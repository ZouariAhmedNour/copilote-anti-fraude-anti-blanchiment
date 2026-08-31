package com.copilote.antifraud.backend.risk.service;

import com.copilote.antifraud.backend.risk.dto.response.RiskAssessmentResponseDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskScreeningResponseDto;

import java.util.List;

/**
 * Orchestration of the risk engine: analyze, score, decide, persist, explain.
 *
 * <p>The engine is the only entry point that writes assessments. It delegates
 * detection to the behavior module, pricing to {@link RiskScoringService} and the
 * alert criterion to {@link RiskThresholdService}, keeping each responsibility in
 * one place.</p>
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
     * Runs the full pipeline and answers the operational question: does this
     * transaction raise an alert?
     *
     * <p>Same write as {@link #evaluateTransaction}, same idempotence — only the
     * shape of the answer differs. The alert decision is persisted alongside the
     * score so it can be audited later, even if an administrator moves the
     * thresholds afterwards.</p>
     *
     * @param transactionId transaction to screen
     * @return the alert verdict and the reasons behind it
     */
    RiskScreeningResponseDto screenTransaction(Long transactionId);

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

    /**
     * Supervision queue: the assessments that raised an alert, worst score first.
     *
     * @param limit maximum number of rows, to keep the response bounded
     * @return assessments without their factors, for the analyst dashboard
     */
    List<RiskAssessmentResponseDto> getTriggeredAlerts(int limit);
}