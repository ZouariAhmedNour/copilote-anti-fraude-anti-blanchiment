package com.copilote.antifraud.backend.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(
        name = "RefreshTokenRequest",
        description = "Refresh token used to obtain a new access token"
)
public class RefreshTokenRequest {

    @Schema(
            description = "Refresh token previously issued by Keycloak",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    @NotBlank(message = "Refresh token is required")
    private String refreshToken;
}