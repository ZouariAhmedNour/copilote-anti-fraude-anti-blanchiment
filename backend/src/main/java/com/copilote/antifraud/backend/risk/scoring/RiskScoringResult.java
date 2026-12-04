package com.copilote.antifraud.backend.risk.scoring;

import com.copilote.antifraud.backend.risk.entity.RiskFactor;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.util.List;

/**
 * Outcome of a pure scoring pass: the weighted factors, the bounded total, the
 * resulting level and the alert decision. Contains no persistence concern, which
 * makes the scoring service trivially unit-testable (report section 17).
 *
 * <p>The {@link RiskFactor} instances are detached: their {@code assessment} is
 * set by the engine right before saving.</p>
 *
 * <p><b>Arithmetic invariant</b>, worth asserting in a unit test:
 * {@code baseScore + sum(factors.points) == totalScore}. It holds exactly, even
 * after the diminishing-returns allocation and its roundings, which is what lets
 * an analyst recompute a score by hand from the factor rows.</p>
 */
@Getter
@AllArgsConstructor
@Builder
public class RiskScoringResult {

    /** Points contributed by the BASE_SCORE rule (0 when inactive or absent). */
    private final int baseScore;

    /** Bounded final score: base score plus every factor's allocated points. */
    private final int totalScore;

    /** Level obtained by classifying {@link #totalScore} against the thresholds. */
    private final RiskLevel riskLevel;

    /** True when {@link #riskLevel} is configured to raise an alert. */
    private final boolean alertTriggered;

    /** Readable justification of the decision, whichever way it went. */
    private final String alertReason;

    /** One entry per priced signal, highest contribution first. */
    private final List<RiskFactor> factors;
}