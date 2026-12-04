package com.copilote.antifraud.backend.risk.dto.response;

import com.copilote.antifraud.backend.risk.enums.RiskRuleType;
import com.copilote.antifraud.backend.risk.enums.RiskSeverity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** A configurable rule as exposed to the administration UI. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Regle de risque")
public class RiskRuleResponseDto {

    @Schema(example = "2")
    private Long id;

    @Schema(example = "Montant fortement inhabituel")
    private String name;

    @Schema(example = "BEHAVIOR_AMOUNT")
    private RiskRuleType type;

    @Schema(description = "Points ajoutes avant multiplicateur de gravite", example = "30")
    private Integer weight;

    @Schema(example = "window_days=90;min_severity=MEDIUM")
    private String parameters;

    @Schema(example = "HIGH")
    private RiskSeverity severity;

    @Schema(example = "true")
    private Boolean active;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}
