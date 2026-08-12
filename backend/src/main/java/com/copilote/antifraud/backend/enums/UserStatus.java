package com.copilote.antifraud.backend.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Possible statuses of a user account")
public enum UserStatus {
    ACTIVE,
    INACTIVE,
    SUSPENDED
}