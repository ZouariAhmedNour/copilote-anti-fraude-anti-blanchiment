package com.copilote.antifraud.backend.beneficiary.dto.responses;

import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryStatus;
import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryType;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Beneficiary data returned by the API")
public class BeneficiaryResponseDto {

    @Schema(example = "1")
    private Long id;

    @Schema(example = "3")
    private Long ownerClientId;

    @Schema(description = "Id of the linked client when the beneficiary is INTERNAL, null otherwise", example = "7")
    private Long linkedClientId;

    @Schema(example = "32001987654321098765")
    private String rib;

    @Schema(example = "Sami Ben Ali")
    private String fullName;

    @Schema(example = "Tunisie")
    private String country;

    @Schema(example = "Attijari Bank")
    private String bankName;

    @Schema(example = "INTERNAL")
    private BeneficiaryType type;

    @Schema(example = "ACTIVE")
    private BeneficiaryStatus status;

    @Schema(example = "5")
    private Integer usageCount;

    @Schema(description = "True if this beneficiary is considered usual for its owner", example = "true")
    private Boolean usual;

    @Schema(example = "2026-05-01T10:15:00")
    private LocalDateTime firstUsedAt;

    @Schema(example = "2026-08-14T09:32:00")
    private LocalDateTime lastUsedAt;

    @Schema(example = "2026-05-01")
    private LocalDate creationDate;
}
