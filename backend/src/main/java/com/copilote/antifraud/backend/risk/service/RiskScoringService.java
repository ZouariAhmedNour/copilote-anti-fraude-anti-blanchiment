package com.copilote.antifraud.backend.risk.service;

import com.copilote.antifraud.backend.behavior.dto.response.BehaviorAnalysisResponseDto;
import com.copilote.antifraud.backend.risk.scoring.RiskScoringResult;

/**
 * Pure weighted scoring: turns behavioral signals into priced factors.
 *
 * <p>No persistence, no HTTP, no clock beyond the factor timestamps, so the same
 * analysis and the same rules always produce the same result (report section 12,
 * reproducibility) and each rule can be unit-tested in isolation (section 17).</p>
 */
public interface RiskScoringService {

    /**
     * Prices every signal of an analysis against the active rules.
     *
     * @param analysis outcome of {@code BehaviorAnalysisService.analyzeTransaction}
     * @return base score, bounded total, level and the detached factors
     */
    RiskScoringResult score(BehaviorAnalysisResponseDto analysis);
}