package com.copilote.antifraud.backend.behavior.enums;

/**
 * Types of deviation the analysis service can detect for a single transaction
 * against a client's behavioral profile.
 */
public enum DeviationType {

    /** Amount far above the client's usual amounts (z-score or median-ratio). */
    AMOUNT_ANOMALY,

    /** Destination country never (or rarely) seen for this client. */
    NEW_COUNTRY,

    /** Beneficiary never (or rarely) used by this client. */
    NEW_BENEFICIARY,

    /** Transaction executed at an hour outside the client's habitual hours. */
    UNUSUAL_HOUR,

    /** Abnormally high number of transactions over a day compared to the usual rhythm. */
    FREQUENCY_ANOMALY,

    /** Several transactions concentrated in a very short window (seconds/minutes). */
    BURST_ACTIVITY
}
