package com.copilote.antifraud.backend.auth.security;

/**
 * Constants for Spring Security @PreAuthorize expressions.
 * Centralizes role expressions to avoid magic strings across controllers and services.
 */
public final class SecurityRoles {

    private SecurityRoles() {
        // Private constructor to prevent instantiation
    }

    public static final String SUPER_ADMIN        = "hasRole('SUPER_ADMIN')";
    public static final String ADMIN              = "hasRole('ADMIN')";
    public static final String AGENT              = "hasRole('AGENT')";
    public static final String ANALYST            = "hasRole('ANALYST')";
    public static final String COMPLIANCE_OFFICER = "hasRole('COMPLIANCE_OFFICER')";
    public static final String SUPERVISOR         = "hasRole('SUPERVISOR')";
    public static final String AUDITOR            = "hasRole('AUDITOR')";
    public static final String CLIENT             = "hasRole('CLIENT')";

    // Combined role helpers if needed
    public static final String ADMIN_OR_SUPER_ADMIN = "hasAnyRole('ADMIN', 'SUPER_ADMIN')";
    public static final String STAFF                = "hasAnyRole('SUPER_ADMIN', 'ADMIN', 'AGENT', 'ANALYST', 'SUPERVISOR', 'COMPLIANCE_OFFICER', 'AUDITOR')";
}
