package com.copilote.antifraud.backend.behavior.enums;

/** Gravite d'un ecart comportemental, du plus benin au plus grave. */
public enum DeviationSeverity {

    NONE,
    LOW,
    MEDIUM,
    HIGH,
    CRITICAL;

    /** Rang ordinal explicite, pour comparer deux severites sans dependre de l'ordre de declaration. */
    public int rank() {
        return ordinal();
    }

    /** Renvoie la plus grave des deux severites. */
    public static DeviationSeverity max(DeviationSeverity a, DeviationSeverity b) {
        if (a == null) {
            return b == null ? NONE : b;
        }
        if (b == null) {
            return a;
        }
        return a.rank() >= b.rank() ? a : b;
    }
}