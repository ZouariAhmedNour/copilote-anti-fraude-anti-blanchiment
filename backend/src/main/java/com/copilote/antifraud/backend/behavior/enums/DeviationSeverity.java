package com.copilote.antifraud.backend.behavior.enums;

/**
 * Severity attached to a detected deviation.
 *
 * <p>This is a qualitative intensity, NOT a score. The behavior module measures
 * "how far from normal" a signal is; converting that into weighted points is the
 * responsibility of the future {@code risk} module.</p>
 */
public enum DeviationSeverity {
    NONE,
    LOW,
    MEDIUM,
    HIGH,
    CRITICAL
}
