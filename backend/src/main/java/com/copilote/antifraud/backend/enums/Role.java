package com.copilote.antifraud.backend.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "User roles available in the system")
public enum Role {

    @Schema(description = "Technical and functional administrator")
    ADMIN,

    @Schema(description = "AML/CFT compliance officer")
    COMPLIANCE_OFFICER,

    @Schema(description = "Investigation team supervisor")
    SUPERVISOR,

    @Schema(description = "Fraud and AML analyst")
    ANALYST,

    @Schema(description = "Read-only auditor")
    AUDITOR
}