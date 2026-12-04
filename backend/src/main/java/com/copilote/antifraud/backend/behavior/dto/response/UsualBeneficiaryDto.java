package com.copilote.antifraud.backend.behavior.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Beneficiaire observe dans la baseline du client")
public class UsualBeneficiaryDto {

    @Schema(description = "Identifiant du beneficiaire", example = "37")
    private Long beneficiaryId;

    @Schema(description = "Libelle denormalise au moment du calcul", example = "STEG")
    private String beneficiaryName;

    @Schema(description = "Nombre de virements vers ce beneficiaire dans la baseline", example = "6")
    private Integer occurrenceCount;

    @Schema(description = "Jours calendaires distincts concernes : critere anti-rafale", example = "6")
    private Integer distinctDays;

    @Schema(description = "Part des transactions de la baseline, entre 0 et 1", example = "0.4286")
    private Double share;

    @Schema(description = "Volume cumule verse a ce beneficiaire sur la baseline", example = "742.500")
    private Double totalAmount;

    @Schema(description = "Vrai si le beneficiaire a franchi tous les criteres de maturation", example = "true")
    private Boolean usual;

    private LocalDateTime firstSeen;

    private LocalDateTime lastSeen;
}