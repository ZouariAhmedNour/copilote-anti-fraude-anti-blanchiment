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
    // rawPoints = round(rule.weight * multiplier(signal.severity))
    private double multiplierLow = 0.5;
    private double multiplierMedium = 0.75;
    private double multiplierHigh = 1.0;
    private double multiplierCritical = 1.25;

    /**
     * Raw value at which a SECONDARY factor consumes the whole remaining risk.
     *
     * <p>Governs the diminishing-returns aggregation. A secondary factor priced
     * at {@code rawPoints} consumes {@code rawPoints / saturationScale} of the
     * risk still available below {@link #maxScore}. With the default 50, a
     * secondary factor worth 50 points or more absorbs everything that is left;
     * one worth 25 absorbs half of it.</p>
     *
     * <p><b>Why this knob exists.</b> A plain sum saturated at 100 as soon as
     * three factors fired, so a 4-signal attack and a 6-signal attack both
     * scored exactly 100 and the supervision queue could not be ranked. Lower
     * this value to make the engine harsher, raise it to make secondary factors
     * matter less.</p>
     *
     * <p>Must be strictly positive; a non-positive value falls back to
     * {@link #maxScore}, which reproduces a pure noisy-OR.</p>
     */
    private double saturationScale = 50.0;

    /**
     * Whether a transaction that could NOT be scored against a behavioral
     * baseline should raise an alert anyway.
     *
     * <p>When the client has no usable baseline, the behavior module emits no
     * signal, so the score collapses to the base score and the transaction is
     * classified NORMAL. That is a fail-open: an operation nobody was able to
     * judge comes out looking clean. Set this to {@code true} to send those
     * cases to the analyst queue instead — stricter, and noisier on a freshly
     * loaded database where no profile has been computed yet.</p>
     *
     * <p>Default {@code false} to preserve the current behavior; whatever the
     * setting, the reason string always states that no reference existed.</p>
     */
    private boolean alertOnUnscorable = false;

    /**
     * Level returned when no threshold row matches a score (misconfigured table).
     * Fail-safe: better to over-flag than to silently return NORMAL.
     */
    private String fallbackLevel = "CRITICAL";

    /** Effective saturation scale, guarded against a non-positive setting. */
    public double effectiveSaturationScale() {
        return saturationScale > 0 ? saturationScale : maxScore;
    }
}