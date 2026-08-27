package com.copilote.antifraud.backend.behavior.enums;

/**
 * Overall behavioral state of a client's transaction profile.
 *
 * <p>This is a qualitative label derived from the materialized snapshot. It is
 * intentionally decoupled from any risk score: the behavior module only
 * describes the client, while the future {@code risk} module turns signals into
 * points.</p>
 */
public enum BehaviorStatus {

    /** Fewer than the configured minimum number of transactions: profile not reliable yet. */
    INSUFFICIENT_DATA,

    /** Regular, low-dispersion behavior. */
    STABLE,

    /** Recent activity diverges from the historical baseline (spending is shifting). */
    CHANGING,

    /** High dispersion / irregular pattern without being clearly fraudulent. */
    UNUSUAL,

    /**
     * Reserved for the risk module. The behavior module never assigns this value;
     * it exists so the enum contract matches the functional report.
     */
    HIGH_RISK
}
