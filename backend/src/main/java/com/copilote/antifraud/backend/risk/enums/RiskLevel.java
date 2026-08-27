package com.copilote.antifraud.backend.risk.enums;

public enum RiskLevel {

    NORMAL("NORMAL"),
    MEDIUM("RISQUE MOYEN"),
    HIGH("RISQUE ELEVE"),
    CRITICAL("RISQUE CRITIQUE");

    private final String label;

    RiskLevel(String label) {
        this.label = label;
    }

    /** Human-readable French label, safe to display as-is. */
    public String getLabel() {
        return label;
    }
}