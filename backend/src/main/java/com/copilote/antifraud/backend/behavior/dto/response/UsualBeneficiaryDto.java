package com.copilote.antifraud.backend.behavior.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * A beneficiary of the client's profile with its usage statistics.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Beneficiaire observe dans le profil comportemental")
public class UsualBeneficiaryDto {

    @Schema(example = "1024")
    private Long beneficiaryId;

    @Schema(example = "Sami Ben Ali")
    private String beneficiaryName;

    @Schema(description = "Nombre d'occurrences dans la fenetre", example = "5")
    private Integer occurrenceCount;

    @Schema(description = "Part du volume (0..1)", example = "0.1200")
    private BigDecimal share;

    @Schema(description = "Vrai si le beneficiaire atteint le seuil d'habitude", example = "true")
    private Boolean usual;

    private LocalDateTime firstSeen;

    private LocalDateTime lastSeen;
}
