package com.copilote.antifraud.backend.client.dto.responses;

import com.copilote.antifraud.backend.client.models.enums.ClientStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Payload returned to the client for read operations.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Client data returned by the API")
public class ClientResponseDto {

    @Schema(example = "1")
    private Long id;

    @Schema(example = "Ben Ali")
    private String lastName;

    @Schema(example = "Ahmed")
    private String firstName;

    @Schema(example = "1995-03-20")
    private LocalDate dateOfBirth;

    @Schema(example = "Tunisian")
    private String nationality;

    @Schema(example = "12345678")
    private String identityNumber;

    @Schema(example = "12 Avenue Habib Bourguiba, Tunis")
    private String address;

    @Schema(example = "+216 20 123 456")
    private String phoneNumber;

    @Schema(example = "ahmed.benali@example.com")
    private String email;

    @Schema(example = "2026-08-11")
    private LocalDate creationDate;

    @Schema(example = "ACTIVE")
    private ClientStatus status;

    @Schema(example = "25.50")
    private BigDecimal riskScore;
}