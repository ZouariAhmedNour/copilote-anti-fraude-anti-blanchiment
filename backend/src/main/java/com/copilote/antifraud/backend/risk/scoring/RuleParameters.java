package com.copilote.antifraud.backend.risk.scoring;

import com.copilote.antifraud.backend.behavior.enums.DeviationSeverity;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Read-only view over a rule's {@code parameters} column.
 *
 * <p>Format is the same {@code key=value;key=value} convention already used by
 * the behavior module for its {@code evidence} strings: readable in a Swagger
 * payload, greppable in the database, no JSON parser needed. Unknown keys are
 * ignored, so an admin can store documentation-only parameters (for instance
 * {@code window_days=90}) next to the ones the engine reads.</p>
 *
 * <p>Keys understood by the scoring service:</p>
 * <ul>
 *   <li>{@code multiplier_low}, {@code multiplier_medium}, {@code multiplier_high},
 *       {@code multiplier_critical} — override the global defaults;</li>
 *   <li>{@code min_severity} — ignore signals weaker than this severity.</li>
 * </ul>
 */
public final class RuleParameters {

    private final Map<String, String> values = new HashMap<>();

    private RuleParameters(String raw) {
        if (raw == null || raw.isBlank()) {
            return;
        }
        for (String pair : raw.split(";")) {
            int eq = pair.indexOf('=');
            if (eq <= 0) {
                continue;
            }
            String key = pair.substring(0, eq).trim().toLowerCase(Locale.ROOT);
            String value = pair.substring(eq + 1).trim();
            if (!key.isEmpty() && !value.isEmpty()) {
                values.put(key, value);
            }
        }
    }

    /** Parses a raw parameters string; {@code null} or blank yields an empty view. */
    public static RuleParameters parse(String raw) {
        return new RuleParameters(raw);
    }

    /** Numeric parameter, or {@code defaultValue} when absent or unparseable. */
    public double getDouble(String key, double defaultValue) {
        String raw = values.get(key.toLowerCase(Locale.ROOT));
        if (raw == null) {
            return defaultValue;
        }
        try {
            return Double.parseDouble(raw);
        } catch (NumberFormatException ex) {
            return defaultValue;
        }
    }

    /**
     * Minimum severity a signal must reach to be priced by this rule.
     *
     * @return the configured severity, or {@code null} when the rule accepts any
     */
    public DeviationSeverity getMinSeverity() {
        String raw = values.get("min_severity");
        if (raw == null) {
            return null;
        }
        try {
            return DeviationSeverity.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    /** True when no parameter was provided. */
    public boolean isEmpty() {
        return values.isEmpty();
    }
}
