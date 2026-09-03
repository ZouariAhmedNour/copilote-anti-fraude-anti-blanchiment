package com.copilote.antifraud.backend.investigation.dto.request;

import com.copilote.antifraud.backend.investigation.enums.AlertVerdict;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Verdict de l'analyste sur une alerte du dossier.
 *
 * <p>C'est la vraie sortie d'une investigation, et la seule verite terrain
 * exploitable pour mesurer le moteur : un type de regle qui accumule les
 * {@code FALSE_POSITIVE} est une regle a retarifer.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AlertVerdictRequestDto {

    @NotNull(message = "Le verdict est obligatoire")
    private AlertVerdict verdict;

    /** Justification libre, fortement recommandee pour un verdict de fraude. */
    @Size(max = 1000, message = "1000 caracteres maximum")
    private String note;
}
