package com.copilote.antifraud.backend.behavior.dto.response;

import com.copilote.antifraud.backend.behavior.enums.DeviationSeverity;
import com.copilote.antifraud.backend.behavior.enums.DeviationType;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

/**
 * One typed deviation detected for a transaction against the client's profile.
 *
 * <p>{@code score} is a normalized measure of intensity (e.g. the z-score for an
 * amount anomaly, or a ratio), NOT a risk-point value. The {@code risk} module
 * decides how much each signal is worth.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Signal d'ecart detecte pour une transaction")
public class BehaviorSignalDto {

    @Schema(description = "Type d'ecart", example = "AMOUNT_ANOMALY")
    private DeviationType type;

    @Schema(description = "Intensite qualitative de l'ecart", example = "HIGH")
    private DeviationSeverity severity;

    @Schema(description = "Mesure normalisee de l'intensite (z-score, ratio...). Ce n'est PAS un score de risque.",
            example = "4.87")
    private double score;

    @Schema(description = "Explication lisible du signal (FR)",
            example = "Montant 7800.00 tres au-dessus de l'habituel (z-score = 4.87)")
    private String message;

    @Schema(description = "Preuves brutes cle=valeur pour l'audit et l'explication LLM",
            example = "z_score=4.87;mean=87.50;stddev=1584.00;amount=7800.00")
    private String evidence;
}
