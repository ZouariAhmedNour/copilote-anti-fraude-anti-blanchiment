package com.copilote.antifraud.backend.beneficiary.dto.request;

import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Request used to create a new beneficiary")
public class CreateBeneficiaryRequest {

    @NotBlank(message = "Le nom du bénéficiaire est obligatoire")
    @Size(max = 150)
    @Schema(
            description = "Name of the beneficiary",
            example = "Beneficiary Name",
            maxLength = 150,
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private String name;

    @Size(max = 20)
    @Schema(
            description = "Bank account number of the beneficiary",
            example = "12345678901234567890",
            maxLength = 20
    )
    private String accountNumber;

    @Size(max = 34, message = "L'IBAN ne doit pas dépasser 34 caractères")
    @Schema(
            description = "International Bank Account Number (IBAN) of the beneficiary",
            example = "TN5900012345678901234567",
            maxLength = 34
    )
    private String iban;

    @Size(max = 150)
    @Schema(
            description = "Name of the beneficiary's bank",
            example = "Example Bank",
            maxLength = 150
    )
    private String bankName;

    @Size(max = 100)
    @Schema(
            description = "Country where the beneficiary's bank is located",
            example = "Tunisia",
            maxLength = 100
    )
    private String country;

    @Size(max = 11, message = "Le SWIFT/BIC doit faire 8 ou 11 caractères")
    @Schema(
            description = "SWIFT/BIC code of the beneficiary's bank",
            example = "EXAMPLETXXX",
            maxLength = 11
    )
    private String swiftBic;

    @NotNull(message = "Le compte associé est obligatoire")
    @Schema(
            description = "ID of the account associated with the beneficiary",
            example = "101",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private Long accountId;
}