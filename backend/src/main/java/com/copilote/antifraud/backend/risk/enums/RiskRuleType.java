package com.copilote.antifraud.backend.risk.enums;

import com.copilote.antifraud.backend.behavior.enums.DeviationType;

public enum RiskRuleType {

    /** Inherent starting score applied to every evaluated transaction. */
    BASE_SCORE,

    /** Amount far above the client's usual amounts. */
    BEHAVIOR_AMOUNT,

    /** Beneficiary absent from the client's habits. */
    NEW_BENEFICIARY,

    /** Destination country absent from the client's habits. */
    NEW_COUNTRY,

    /** Transaction executed outside the client's habitual hours. */
    UNUSUAL_TIME,

    /** Abnormally high number of transactions over the observation window. */
    FREQUENCY_ANOMALY,

    /** Several transactions concentrated in a very short window. */
    BURST_ACTIVITY;

    /**
     * Rule type pricing a given behavioral deviation.
     *
     * @param deviation deviation type emitted by the behavior module
     * @return the matching rule type, never {@code null}
     */
    public static RiskRuleType fromDeviation(DeviationType deviation) {
        return switch (deviation) {
            case AMOUNT_ANOMALY -> BEHAVIOR_AMOUNT;
            case NEW_BENEFICIARY -> NEW_BENEFICIARY;
            case NEW_COUNTRY -> NEW_COUNTRY;
            case UNUSUAL_HOUR -> UNUSUAL_TIME;
            case FREQUENCY_ANOMALY -> FREQUENCY_ANOMALY;
            case BURST_ACTIVITY -> BURST_ACTIVITY;
        };
    }
}
