package com.copilote.antifraud.backend.behavior.enums;

/** Nature d'un ecart detecte entre une transaction et la baseline de son client. */
public enum DeviationType {

    /** Montant hors de la distribution habituelle (z-score robuste sur mediane + MAD). */
    AMOUNT_ANOMALY,

    /** Pays de destination absent de la baseline, ou vu trop peu pour etre une habitude. */
    NEW_COUNTRY,

    /** Beneficiaire absent de la baseline, ou vu trop peu pour etre une habitude. */
    NEW_BENEFICIARY,

    /** Creneau horaire hors des habitudes du client (tolerance de +/- 1 h). */
    UNUSUAL_HOUR,

    /** Nombre de transactions sur 24 h tres superieur au rythme de la baseline. */
    FREQUENCY_ANOMALY,

    /** Plusieurs transactions concentrees sur quelques minutes. */
    BURST_ACTIVITY
}