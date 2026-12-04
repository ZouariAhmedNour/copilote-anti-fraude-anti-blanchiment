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
 * Verdict compact d'un screening : alerte ou non, et pourquoi.
 *
 * <p>Volontairement plus etroit que {@link RiskAssessmentResponseDto} : l'appelant
 * qui pose la question « faut-il agir sur cette transaction ? » veut une reponse
 * binaire justifiee, pas le detail complet des facteurs. Les trois facteurs les
 * plus contributifs suffisent a comprendre la decision ; le detail integral reste
 * accessible sur {@code GET /assessments/transactions/{id}}.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Verdict d'alerte pour une transaction")
public class RiskScreeningResponseDto {

    @Schema(example = "18")
    private Long transactionId;

    @Schema(example = "4")
    private Long clientId;

    /** La reponse a la question posee. */
    @Schema(description = "Vrai si cette transaction doit remonter a un analyste", example = "true")
    private Boolean alertTriggered;

    @Schema(description = "Justification de la decision, dans les deux sens",
            example = "Score 92/100 classe RISQUE CRITIQUE : au-dessus du seuil d'alerte configure. "
                    + "Facteur dominant : Montant de 2850.00 contre une mediane habituelle de 100.00 (38 pts).")
    private String alertReason;

    @Schema(description = "Score final borne a 100", example = "92")
    private Integer totalScore;

    @Schema(example = "CRITICAL")
    private RiskLevel riskLevel;

    @Schema(description = "Libelle lisible du niveau", example = "RISQUE CRITIQUE")
    private String riskLevelLabel;

    /**
     * Faux quand le client n'avait pas de baseline exploitable.
     *
     * <p>A traiter differemment d'un {@code alertTriggered = false} concluant :
     * ici le moteur n'a pas juge l'operation, il a seulement constate qu'il ne
     * pouvait pas la juger. Un score bas ne vaut alors pas quitus.</p>
     */
    @Schema(description = "Faux si aucune reference comportementale n'existait : le score n'est pas concluant",
            example = "true")
    private Boolean conclusive;

    @Schema(description = "Statut comportemental du client au moment de l'evaluation", example = "HIGH_RISK")
    private BehaviorStatus behaviorStatus;

    @Schema(description = "Nombre total de facteurs declenches", example = "5")
    private Integer factorCount;

    @Schema(description = "Les trois facteurs les plus contributifs, en clair",
            example = "[\"Montant de 2850.00 contre une mediane habituelle de 100.00 (38 pts)\"]")
    private List<String> topFactors;

    private LocalDateTime evaluatedAt;
}