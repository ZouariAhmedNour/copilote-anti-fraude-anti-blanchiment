package com.copilote.antifraud.backend.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "User roles available in the system")
public enum Role {

    @Schema(description = "System administrator")
    ADMIN,

    @Schema(description = "Fraud and AML analyst")
    ANALYST
}
