package com.copilote.antifraud.backend.risk.dto.request;

import com.copilote.antifraud.backend.risk.enums.RiskRuleType;
import com.copilote.antifraud.backend.risk.enums.RiskSeverity;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Payload to create or update a configurable rule (administrator only). */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Regle de risque configurable")
public class RiskRuleRequestDto {

    @NotBlank(message = "Le nom de la regle est obligatoire")
    @Size(max = 100, message = "Le nom ne doit pas depasser 100 caracteres")
    @Schema(description = "Nom unique de la regle", example = "Montant fortement inhabituel")
    private String name;

    @NotNull(message = "Le type de regle est obligatoire")
    @Schema(description = "Type de facteur price par la regle", example = "BEHAVIOR_AMOUNT")
    private RiskRuleType type;

    @NotNull(message = "Le poids est obligatoire")
    @Min(value = 0, message = "Le poids ne peut pas etre negatif")
    @Max(value = 100, message = "Le poids ne peut pas depasser 100")
    @Schema(description = "Points ajoutes quand la regle se declenche", example = "30")
    private Integer weight;

    @Size(max = 1000, message = "Les parametres ne doivent pas depasser 1000 caracteres")
    @Schema(description = "Parametres au format cle=valeur;cle=valeur. Cles lues par le moteur : "
            + "multiplier_low, multiplier_medium, multiplier_high, multiplier_critical, min_severity.",
            example = "window_days=90;min_severity=MEDIUM;multiplier_critical=1.25")
    private String parameters;

    @NotNull(message = "La gravite est obligatoire")
    @Schema(description = "Gravite associee a la regle", example = "HIGH")
    private RiskSeverity severity;

    @Schema(description = "Regle active ou non (defaut : true)", example = "true")
    private Boolean active;
}
