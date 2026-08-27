package com.copilote.antifraud.backend.risk.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "risk")
@Getter
@Setter
public class RiskProperties {

    /** Upper bound of the final score (report section 6: "borne a 100"). */
    private int maxScore = 100;

    /** Lower bound, kept explicit so a negative-weight rule cannot go below it. */
    private int minScore = 0;

    // --- Default multipliers applied to a rule weight, per signal severity ---
    // points = round(rule.weight * multiplier(signal.severity))
    private double multiplierLow = 0.5;
    private double multiplierMedium = 0.75;
    private double multiplierHigh = 1.0;
    private double multiplierCritical = 1.25;

    /**
     * Level returned when no threshold row matches a score (misconfigured table).
     * Fail-safe: better to over-flag than to silently return NORMAL.
     */
    private String fallbackLevel = "CRITICAL";
}
