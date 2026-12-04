package com.copilote.antifraud.backend.auth.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(
        name = "TokenResponse",
        description = "Access and refresh tokens issued by Keycloak"
)
public class TokenResponse {

    @Schema(description = "JWT access token")
    @JsonProperty("access_token")
    private String accessToken;


    @Schema(description = "Token used to obtain a new access token")
    @JsonProperty("refresh_token")
    private String refreshToken;


    @Schema(description = "Access token lifetime in seconds", example = "300")
    @JsonProperty("expires_in")
    private Long expiresIn;


    @Schema(description = "Refresh token lifetime in seconds", example = "1800")
    @JsonProperty("refresh_expires_in")
    private Long refreshExpiresIn;


    @Schema(description = "Token type", example = "Bearer")
    @JsonProperty("token_type")
    private String tokenType;
}