package com.copilote.antifraud.backend.risk.dto.response;

import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Full, explainable outcome of scoring a transaction: the score, its level, and
 * every factor that built it (report section 6).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Resultat du scoring d'une transaction")
public class RiskAssessmentResponseDto {

    @Schema(example = "42")
    private Long id;

    @Schema(example = "18")
    private Long transactionId;

    @Schema(example = "4")
    private Long clientId;

    @Schema(description = "Points du score de base (regle BASE_SCORE)", example = "25")
    private Integer baseScore;

    @Schema(description = "Score final borne a 100", example = "100")
    private Integer totalScore;

    @Schema(example = "CRITICAL")
    private RiskLevel riskLevel;

    @Schema(description = "Libelle lisible du niveau", example = "RISQUE CRITIQUE")
    private String riskLevelLabel;

    @Schema(description = "Une alerte a-t-elle ete declenchee pour cette transaction ?", example = "true")
    private Boolean alertTriggered;

    @Schema(description = "Justification de la decision d'alerte, dans les deux sens",
            example = "Score 92/100 classe RISQUE CRITIQUE : au-dessus du seuil d'alerte configure.")
    private String alertReason;

    @Schema(description = "False si le client n'a aucun profil comportemental", example = "true")
    private Boolean profileAvailable;

    @Schema(description = "Statut comportemental au moment de l'evaluation", example = "STABLE")
    private BehaviorStatus behaviorStatus;

    @Schema(description = "Nombre de facteurs declenches", example = "6")
    private Integer factorCount;

    private LocalDateTime evaluatedAt;

    @Schema(description = "Detail des facteurs, contribution decroissante")
    private List<RiskFactorResponseDto> factors;
}
