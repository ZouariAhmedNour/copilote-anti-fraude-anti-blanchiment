package com.copilote.antifraud.backend.behavior.dto.response;

import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Result of analyzing a single transaction against its client's profile:
 * the list of typed deviation signals (may be empty). No points, no alert are
 * produced here.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Resultat d'analyse comportementale d'une transaction")
public class BehaviorAnalysisResponseDto {

    @Schema(example = "5501")
    private Long transactionId;

    @Schema(example = "17")
    private Long clientId;

    @Schema(description = "Faux si aucun profil n'a encore ete construit pour ce client", example = "true")
    private boolean profileAvailable;

    @Schema(description = "Etat comportemental du profil au moment de l'analyse", example = "STABLE")
    private BehaviorStatus behaviorStatus;

    @Schema(description = "Ecarts detectes (vide si aucun ou profil indisponible/insuffisant)")
    private List<BehaviorSignalDto> signals;

    private LocalDateTime analyzedAt;
}
