package com.copilote.antifraud.backend.beneficiary.dto.response;

import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Response containing detailed information about a beneficiary")
public class BeneficiaryResponse {

    @Schema(
            description = "Unique identifier of the beneficiary",
            example = "45"
    )
    private Long id;

    @Schema(
            description = "Name of the beneficiary",
            example = "Beneficiary Name"
    )
    private String name;

    @Schema(
            description = "Bank account number of the beneficiary",
            example = "12345678901234567890"
    )
    private String accountNumber;

    @Schema(
            description = "International Bank Account Number (IBAN)",
            example = "TN5900012345678901234567"
    )
    private String iban;

    @Schema(
            description = "Name of the beneficiary's bank",
            example = "Example Bank"
    )
    private String bankName;

    @Schema(
            description = "Country where the beneficiary's bank is located",
            example = "Tunisia"
    )
    private String country;

    @Schema(
            description = "SWIFT/BIC code of the beneficiary's bank",
            example = "EXAMPLETXXX"
    )
    private String swiftBic;

    @Schema(
            description = "Current status of the beneficiary",
            example = "ACTIVE"
    )
    private BeneficiaryStatus status;

    @Schema(
            description = "Date and time when the beneficiary was created",
            example = "2026-08-18T14:30:00"
    )
    private LocalDateTime createdAt;

    @Schema(
            description = "Unique identifier of the account associated with the beneficiary",
            example = "101"
    )
    private Long accountId;

    @Schema(
            description = "Account number of the beneficiary owner",
            example = "TN59000987654321098765"
    )
    private String accountNumberOwner;
}