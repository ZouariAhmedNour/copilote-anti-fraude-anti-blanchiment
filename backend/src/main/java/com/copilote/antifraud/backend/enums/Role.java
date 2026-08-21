package com.copilote.antifraud.backend.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "User roles available in the system")
public enum Role {

    @Schema(description = "Seeded once manually in Keycloak. Can create internal users and clients.")
    SUPER_ADMIN,

    @Schema(description = "Technical and functional administrator")
    ADMIN,

    @Schema(description = "Created by a SUPER_ADMIN. Can create clients (customers).")
    AGENT,

    @Schema(description = "AML/CFT compliance officer")
    COMPLIANCE_OFFICER,

    @Schema(description = "Investigation team supervisor")
    SUPERVISOR,

    @Schema(description = "Fraud and AML analyst")
    ANALYST,

    @Schema(description = "Read-only auditor")
    AUDITOR
}