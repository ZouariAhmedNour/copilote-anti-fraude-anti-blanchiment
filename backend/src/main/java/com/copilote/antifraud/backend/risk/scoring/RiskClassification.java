package com.copilote.antifraud.backend.risk.scoring;

import com.copilote.antifraud.backend.risk.enums.RiskLevel;

/**
 * Outcome of classifying a score: which level it falls into, and whether that
 * level raises an alert.
 *
 * <p>The two answers travel together on purpose. Reading them separately would
 * mean two passes over {@code risk_level_threshold} for every evaluation, and
 * would let them drift apart if an administrator retuned the table between the
 * two reads.</p>
 *
 * @param level        matching level, or the configured fallback
 * @param alertTrigger true when this level sends the transaction to the analyst queue
 * @param fallback     true when no threshold row matched and the fallback was applied
 */
public record RiskClassification(RiskLevel level, boolean alertTrigger, boolean fallback) {

    public static RiskClassification of(RiskLevel level, boolean alertTrigger) {
        return new RiskClassification(level, alertTrigger, false);
    }

    /** Fail-safe classification: alert rather than stay silent on a broken table. */
    public static RiskClassification fallbackTo(RiskLevel level) {
        return new RiskClassification(level, true, true);
    }
}