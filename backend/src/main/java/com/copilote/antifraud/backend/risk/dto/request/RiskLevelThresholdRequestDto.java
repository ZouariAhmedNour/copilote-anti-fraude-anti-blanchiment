package com.copilote.antifraud.backend.risk.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Payload to retune one score range. The level itself is not editable: a range
 * is identified by its level, only the bounds move.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Bornes d'un niveau de risque")
public class RiskLevelThresholdRequestDto {

    @NotNull(message = "La borne inferieure est obligatoire")
    @Min(value = 0, message = "La borne inferieure ne peut pas etre negative")
    @Max(value = 100, message = "La borne inferieure ne peut pas depasser 100")
    @Schema(description = "Borne inferieure incluse", example = "31")
    private Integer minScore;

    @NotNull(message = "La borne superieure est obligatoire")
    @Min(value = 0, message = "La borne superieure ne peut pas etre negative")
    @Max(value = 100, message = "La borne superieure ne peut pas depasser 100")
    @Schema(description = "Borne superieure incluse", example = "60")
    private Integer maxScore;

    @Schema(description = "Ce niveau declenche-t-il une alerte ? Absent = valeur actuelle conservee. "
            + "Les niveaux declencheurs doivent former le haut de l'echelle, sinon 409.",
            example = "true")
    private Boolean alertTrigger;
}
