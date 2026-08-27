package com.copilote.antifraud.backend.behavior.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Tunable parameters of the behavior module, bound from {@code behavior.*} in
 * application.properties (relaxed binding, e.g. {@code behavior.window-days}).
 *
 * <p>These are measurement thresholds only. The <b>weights</b> that turn a
 * signal into a risk score belong to the future {@code risk} module
 * ({@code risk_rule}), never here.</p>
 */
@Component
@ConfigurationProperties(prefix = "behavior")
@Getter
@Setter
public class BehaviorProperties {

    /** Sliding window length used to (re)build a profile. */
    private int windowDays = 90;

    /** Minimum number of transactions before a profile is considered reliable. */
    private int minSampleSize = 5;

    /** A value (country/beneficiary/hour) is "usual" if it reaches this count... */
    private int habitMinOccurrences = 2;

    /** ...OR represents at least this share (0..1) of the window volume. */
    private double habitMinShare = 0.05;

    // --- Amount anomaly (z-score) ---
    private double zScoreMedium = 2.0;
    private double zScoreHigh = 3.0;
    private double zScoreCritical = 5.0;

    // --- Amount anomaly fallback when standard deviation is 0 or sample tiny ---
    private double medianRatioMedium = 3.0;
    private double medianRatioHigh = 5.0;
    private double medianRatioCritical = 10.0;

    // --- Unusual hour (night window, inclusive bounds, 0..23) ---
    private int nightHourStart = 0;
    private int nightHourEnd = 5;

    // --- Burst activity ---
    private int burstWindowMinutes = 10;
    private int burstMinCount = 5;

    // --- Frequency anomaly (per 24h vs usual daily rhythm) ---
    private double frequencyDailyMultiplier = 3.0;
    private int frequencyMinDailyCount = 3;

    // --- Behavior status classification ---
    /** recentMean/windowMean above this => CHANGING. */
    private double changingRatioThreshold = 1.5;
    /** coefficient of variation at/under this => clearly STABLE. */
    private double stableCvThreshold = 0.5;
    /** coefficient of variation at/above this => UNUSUAL. */
    private double unusualCvThreshold = 1.0;
}
