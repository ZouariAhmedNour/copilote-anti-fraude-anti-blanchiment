package com.copilote.antifraud.backend.client.dto.requests;

import com.copilote.antifraud.backend.client.models.enums.ClientStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Payload used to create or update a client.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Request payload to create or update a client")
public class ClientRequestDto {

    @NotBlank
    @Size(max = 100)
    @Schema(description = "Client last name", example = "Ben Ali")
    private String lastName;

    @NotBlank
    @Size(max = 100)
    @Schema(description = "Client first name", example = "Ahmed")
    private String firstName;

    @NotNull
    @Past
    @Schema(description = "Date of birth", example = "1995-03-20")
    private LocalDate dateOfBirth;

    @NotBlank
    @Schema(description = "Nationality", example = "Tunisian")
    private String nationality;

    @NotBlank
    @Size(max = 50)
    @Schema(description = "National identity number", example = "12345678")
    private String identityNumber;

    @NotBlank
    @Schema(description = "Home address", example = "12 Avenue Habib Bourguiba, Tunis")
    private String address;

    @NotBlank
    @Pattern(regexp = "^\\+?[0-9\\-\\s]{6,20}$")
    @Schema(description = "Phone number", example = "+216 20 123 456")
    private String phoneNumber;

    @NotBlank
    @Email
    @Schema(description = "Email address", example = "ahmed.benali@example.com")
    private String email;

    @Schema(description = "Client status (optional on creation, defaults to ACTIVE)", example = "ACTIVE")
    private ClientStatus status;

    @NotNull
    @DecimalMin("0.0")
    @DecimalMax("100.0")
    @Schema(description = "Risk score between 0 and 100", example = "25.50")
    private BigDecimal riskScore;

    @NotBlank
    @Size(min = 8, max = 100, message = "Password must be between 8 and 100 characters")
    @Schema(description = "Initial password for the client's Keycloak account", example = "StrongPassw0rd!")
    private String password;
}