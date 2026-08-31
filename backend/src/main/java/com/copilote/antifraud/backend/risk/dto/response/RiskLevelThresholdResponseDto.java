package com.copilote.antifraud.backend.risk.dto.response;

import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A score range as exposed to the administration UI. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Bornes d'un niveau de risque")
public class RiskLevelThresholdResponseDto {

    @Schema(example = "2")
    private Long id;

    @Schema(example = "MEDIUM")
    private RiskLevel level;

    @Schema(description = "Libelle lisible du niveau", example = "RISQUE MOYEN")
    private String label;

    @Schema(description = "Borne inferieure incluse", example = "31")
    private Integer minScore;

    @Schema(description = "Borne superieure incluse", example = "60")
    private Integer maxScore;

    @Schema(description = "Un score classe a ce niveau declenche une alerte", example = "true")
    private Boolean alertTrigger;
}