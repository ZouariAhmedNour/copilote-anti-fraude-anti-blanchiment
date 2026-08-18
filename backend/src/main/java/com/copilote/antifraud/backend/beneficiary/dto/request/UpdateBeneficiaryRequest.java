package com.copilote.antifraud.backend.beneficiary.dto.request;

import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Request used to update an existing beneficiary")
public class UpdateBeneficiaryRequest {

    @Size(max = 150)
    @Schema(
            description = "Updated name of the beneficiary",
            example = "Beneficiary Name",
            maxLength = 150
    )
    private String name;

    @Size(max = 150)
    @Schema(
            description = "Updated name of the beneficiary's bank",
            example = "Example Bank",
            maxLength = 150
    )
    private String bankName;

    @Size(max = 100)
    @Schema(
            description = "Updated country of the beneficiary's bank",
            example = "Tunisia",
            maxLength = 100
    )
    private String country;

    @Size(max = 11)
    @Schema(
            description = "Updated SWIFT/BIC code of the beneficiary's bank",
            example = "EXAMPLETXXX",
            maxLength = 11
    )
    private String swiftBic;

    @Schema(
            description = "Current status of the beneficiary",
            example = "ACTIVE"
    )
    private BeneficiaryStatus status;
}