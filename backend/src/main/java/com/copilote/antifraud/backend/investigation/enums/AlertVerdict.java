package com.copilote.antifraud.backend.investigation.enums;

/**
 * Decision de l'analyste sur UNE alerte du dossier.
 *
 * <p>Le verdict est porte par l'alerte et non par le dossier : un dossier de
 * cinq virements nocturnes peut parfaitement conclure a une fraude sur deux
 * d'entre eux et a un faux positif sur les trois autres. Un verdict unique au
 * niveau du dossier ecraserait cette nuance, qui est precisement le travail de
 * l'analyste.</p>
 *
 * <p>Ces verdicts sont aussi la seule source de verite terrain exploitable pour
 * mesurer la qualite du moteur de scoring : le taux de {@code FALSE_POSITIVE}
 * par type de regle dit quelles ponderations sont a revoir.</p>
 */
public enum AlertVerdict {

    /** Etat initial au rattachement : personne n'a encore tranche. */
    PENDING("A qualifier", false),

    /** Operation frauduleuse ou suspecte retenue. */
    CONFIRMED_FRAUD("Fraude confirmee", true),

    /** Alerte injustifiee : le comportement etait legitime. */
    FALSE_POSITIVE("Faux positif", true),

    /** Elements insuffisants pour trancher dans un sens ou dans l'autre. */
    INCONCLUSIVE("Non concluant", true);

    private final String label;
    private final boolean decided;

    AlertVerdict(String label, boolean decided) {
        this.label = label;
        this.decided = decided;
    }

    public String getLabel() {
        return label;
    }

    /** Vrai si un analyste s'est prononce, quel que soit le sens. */
    public boolean isDecided() {
        return decided;
    }
}
