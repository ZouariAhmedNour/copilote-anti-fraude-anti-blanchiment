package com.copilote.antifraud.backend.user.dto;

import com.copilote.antifraud.backend.enums.Role;
import com.copilote.antifraud.backend.enums.UserStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(
        name = "UserResponse",
        description = "User information returned by the API"
)
public class UserResponse {

    @Schema(description = "Unique identifier of the user", example = "550e8400-e29b-41d4-a716-446655440000")
    private UUID id;

    @Schema(description = "User's first name", example = "Heifa")
    private String firstName;

    @Schema(description = "User's last name", example = "Hraiech")
    private String lastName;

    @Schema(description = "User's email", example = "heifa@example.com")
    private String email;

    @Schema(description = "Keycloak user ID (sub claim) linked to this account", example = "f47ac10b-58cc-4372-a567-0e02b2c3d479")
    private UUID keycloakUserId;

    @Schema(description = "User's phone number", example = "+216 20 123 456")
    private String phone;

    @Schema(description = "User's role", example = "ANALYST")
    private Role role;

    @Schema(description = "User's account status", example = "ACTIVE")
    private UserStatus status;

    @Schema(description = "Email of the user who created this account", example = "admin@example.com")
    private String createdBy;

    @Schema(description = "Email of the user who last updated this account", example = "admin@example.com")
    private String updatedBy;

    @Schema(description = "Date when the user was created", example = "2026-08-12T10:30:00")
    private LocalDateTime createdAt;

    @Schema(description = "Date when the user was last updated", example = "2026-08-12T11:00:00")
    private LocalDateTime updatedAt;

    @Schema(description = "Date of the user's last login", example = "2026-08-12T09:15:00")
    private LocalDateTime lastLogin;
}