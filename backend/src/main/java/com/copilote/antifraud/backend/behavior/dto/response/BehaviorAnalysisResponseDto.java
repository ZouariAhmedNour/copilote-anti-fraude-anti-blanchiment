package com.copilote.antifraud.backend.behavior.dto.response;

import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import com.copilote.antifraud.backend.behavior.enums.DeviationSeverity;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Resultat de la confrontation d'une transaction a la baseline de son client.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Analyse comportementale d'une transaction")
public class BehaviorAnalysisResponseDto {

    @Schema(description = "Transaction analysee", example = "1042")
    private Long transactionId;

    @Schema(description = "Client proprietaire du compte source", example = "4")
    private Long clientId;

    @Schema(description = "Faux si aucune baseline exploitable n'existe : tous les signaux sont alors vides",
            example = "true")
    private boolean profileAvailable;

    @Schema(description = "Statut du profil du client au moment de l'analyse", example = "HIGH_RISK")
    private BehaviorStatus behaviorStatus;

    /**
     * Intensite comportementale agregee, 0..100.
     *
     * <p><b>Ce n'est pas un score de risque metier.</b> Il repond a "a quel
     * point cette operation ne ressemble pas a ce client". La ponderation
     * reglementaire, le montant d'exposition et la decision restent du ressort
     * du module {@code risk}, qui consomme ce score comme un facteur parmi
     * d'autres.</p>
     */
    @Schema(description = "Intensite de l'ecart comportemental sur 100 (pas un score de risque metier)",
            example = "99.4")
    private Double deviationScore;

    @Schema(description = "Severite globale deduite du score agrege", example = "CRITICAL")
    private DeviationSeverity severity;

    @Schema(description = "Ecarts detectes, du plus grave au moins grave")
    private List<BehaviorSignalDto> signals;

    // ------------------------------------------------------------------
    // Transparence sur la reference utilisee
    // ------------------------------------------------------------------

    @Schema(description = "Debut de la baseline ayant servi de reference")
    private LocalDateTime baselineStart;

    @Schema(description = "Fin (exclue) de la baseline ayant servi de reference")
    private LocalDateTime baselineEnd;

    @Schema(description = "Nombre de transactions composant la baseline", example = "9")
    private Integer baselineSampleSize;

    /**
     * Vrai si la transaction analysee est elle-meme anterieure a
     * {@code baselineEnd}, donc comprise dans sa propre reference.
     *
     * <p>Le cas reste sain : le z-score robuste repose sur la mediane et le
     * MAD, tres peu deplaces par une valeur unique. Mais l'information est
     * exposee pour que l'analyste sache que la comparaison est legerement
     * conservatrice.</p>
     */
    @Schema(description = "Vrai si la transaction fait partie de la baseline qui lui sert de reference",
            example = "false")
    private boolean transactionInBaseline;

    @Schema(description = "Motif quand aucune analyse n'a pu etre menee",
            example = "Baseline insuffisante : 2 transactions matures pour un minimum de 5")
    private String unavailableReason;

    @Schema(description = "Horodatage de l'analyse")
    private LocalDateTime analyzedAt;
}
