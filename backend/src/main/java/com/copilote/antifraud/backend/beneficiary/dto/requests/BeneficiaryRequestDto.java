package com.copilote.antifraud.backend.beneficiary.dto.requests;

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
@Schema(description = "Request payload to add a beneficiary to a client's address book")
public class BeneficiaryRequestDto {

    @NotNull
    @Schema(description = "Id of the client who owns this beneficiary entry", example = "1")
    private Long ownerClientId;

    @NotBlank
    @Size(max = 20)
    @Schema(description = "Beneficiary account number (RIB)", example = "32001987654321098765")
    private String rib;

    @NotBlank
    @Size(max = 100)
    @Schema(description = "Beneficiary country", example = "Tunisie")
    private String country;

    @Size(max = 150)
    @Schema(description = "Full name, required only if the RIB does not match an existing client", example = "Sami Ben Ali")
    private String fullName;

    @Size(max = 150)
    @Schema(description = "Beneficiary bank name (optional, mainly for external beneficiaries)", example = "Attijari Bank")
    private String bankName;
}
