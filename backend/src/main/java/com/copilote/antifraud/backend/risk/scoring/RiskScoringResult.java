package com.copilote.antifraud.backend.risk.scoring;

import com.copilote.antifraud.backend.risk.entity.RiskFactor;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.util.List;

/**
 * Outcome of a pure scoring pass: the weighted factors, the bounded total and
 * the resulting level. Contains no persistence concern, which makes the scoring
 * service trivially unit-testable (report section 17).
 *
 * <p>The {@link RiskFactor} instances are detached: their {@code assessment} is
 * set by the engine right before saving.</p>
 */
@Getter
@AllArgsConstructor
@Builder
public class RiskScoringResult {

    /** Points contributed by the BASE_SCORE rule (0 when inactive or absent). */
    private final int baseScore;

    /** Sum of base score and all factor points, bounded to the configured range. */
    private final int totalScore;

    /** Level obtained by classifying {@link #totalScore} against the thresholds. */
    private final RiskLevel riskLevel;

    /** One entry per priced signal, in detection order. */
    private final List<RiskFactor> factors;
}
