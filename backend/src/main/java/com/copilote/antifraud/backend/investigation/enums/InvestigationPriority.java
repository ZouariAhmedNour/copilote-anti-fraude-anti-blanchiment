package com.copilote.antifraud.backend.investigation.enums;

import com.copilote.antifraud.backend.risk.enums.RiskLevel;

/**
 * Urgence de traitement d'un dossier.
 *
 * <p>Derivee du pire niveau de risque parmi les alertes rattachees, jamais
 * saisie a la main a l'ouverture. Comme une alerte ne fait que s'ajouter a un
 * dossier vivant, la priorite ne peut que monter : un dossier ne se
 * desescalade pas sous les yeux de l'analyste parce qu'une alerte moins grave
 * vient d'arriver.</p>
 *
 * <p>{@code rank} rend la comparaison explicite. Se reposer sur
 * {@code ordinal()} marcherait tant que personne ne reordonne les constantes
 * — exactement le genre de dependance invisible qui casse six mois plus
 * tard.</p>
 */
public enum InvestigationPriority {

    LOW("Faible", 1),
    MEDIUM("Moyenne", 2),
    HIGH("Elevee", 3),
    URGENT("Urgente", 4);

    private final String label;
    private final int rank;

    InvestigationPriority(String label, int rank) {
        this.label = label;
        this.rank = rank;
    }

    public String getLabel() {
        return label;
    }

    public int getRank() {
        return rank;
    }

    /**
     * Priorite induite par un niveau de risque.
     *
     * <p>{@code null} est traite comme {@code LOW} plutot que par une
     * exception : une alerte dont le niveau serait absent doit apparaitre dans
     * la file, quitte a etre mal classee. La perdre serait pire.</p>
     */
    public static InvestigationPriority fromRiskLevel(RiskLevel level) {
        if (level == null) {
            return LOW;
        }
        return switch (level) {
            case CRITICAL -> URGENT;
            case HIGH -> HIGH;
            case MEDIUM -> MEDIUM;
            case NORMAL -> LOW;
        };
    }

    /** La plus urgente des deux, {@code null} tolere de chaque cote. */
    public static InvestigationPriority max(InvestigationPriority a, InvestigationPriority b) {
        if (a == null) {
            return b == null ? LOW : b;
        }
        if (b == null) {
            return a;
        }
        return a.rank >= b.rank ? a : b;
    }
}
