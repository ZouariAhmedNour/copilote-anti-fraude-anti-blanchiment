package com.copilote.antifraud.backend.behavior.dto.response;

import com.copilote.antifraud.backend.behavior.enums.DeviationSeverity;
import com.copilote.antifraud.backend.behavior.enums.DeviationType;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Un ecart precis entre une transaction et la baseline de son client")
public class BehaviorSignalDto {

    @Schema(description = "Nature de l'ecart", example = "AMOUNT_ANOMALY")
    private DeviationType type;

    @Schema(description = "Gravite de cet ecart pris isolement", example = "CRITICAL")
    private DeviationSeverity severity;

    @Schema(description = "Poids de ce signal dans le score agrege, sur 100", example = "90.0")
    private Double score;

    @Schema(description = "Explication en clair, destinee a l'analyste",
            example = "Montant de 3000.00 contre une mediane habituelle de 100.00 (z robuste = 48.9)")
    private String message;

    @Schema(description = "Valeur observee sur la transaction analysee", example = "3000.00")
    private Double observedValue;

    @Schema(description = "Valeur de reference issue de la baseline", example = "100.00")
    private Double expectedValue;

    @Schema(description = "Rapport observe / attendu, quand il a un sens", example = "30.0")
    private Double deviationRatio;

    @Schema(description = "Trace technique cle=valeur pour l'audit et l'explication automatique",
            example = "method=robust-z;median=100.00;mad=40.00;z=48.90")
    private String evidence;
}