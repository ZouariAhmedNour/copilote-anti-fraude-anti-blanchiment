package com.copilote.antifraud.backend.risk.dto.response;

import com.copilote.antifraud.backend.risk.enums.RiskRuleType;
import com.copilote.antifraud.backend.risk.enums.RiskSeverity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * One line of the score explanation: a rule fired, added points, and here is
 * the proof.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Facteur de risque ayant contribue au score")
public class RiskFactorResponseDto {

    @Schema(example = "17")
    private Long id;

    @Schema(description = "Regle appliquee (null si supprimee depuis)", example = "2")
    private Long ruleId;

    @Schema(example = "BEHAVIOR_AMOUNT")
    private RiskRuleType type;

    @Schema(description = "Explication lisible", example = "Montant 2850.00 au-dessus de l'habituel (z-score = 289.00, moyenne 115.30)")
    private String description;

    @Schema(description = "Contribution au score total", example = "38")
    private Integer points;

    @Schema(description = "Preuve brute cle=valeur pour l'audit",
            example = "method=zscore;z_score=289.00;mean=115.30;rule=Montant fortement inhabituel;weight=30;multiplier=1.25")
    private String evidence;

    @Schema(example = "HIGH")
    private RiskSeverity severity;
}