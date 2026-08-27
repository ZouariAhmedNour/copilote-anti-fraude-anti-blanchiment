package com.copilote.antifraud.backend.behavior.service;

import com.copilote.antifraud.backend.behavior.dto.response.BehaviorAnalysisResponseDto;

/**
 * Compares a single transaction against its client's behavioral profile and
 * returns typed deviation signals. It produces the <b>measure</b> only: no risk
 * points, no alert creation (those belong to the future {@code risk} and
 * {@code alert} modules).
 */
public interface BehaviorAnalysisService {

    /**
     * Analyze one transaction. The transaction is excluded from its own
     * reference profile, and if the client has no profile / insufficient data,
     * the result carries an empty signal list.
     */
    BehaviorAnalysisResponseDto analyzeTransaction(Long transactionId);
}
