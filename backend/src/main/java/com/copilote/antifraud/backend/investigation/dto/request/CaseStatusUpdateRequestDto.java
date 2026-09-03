package com.copilote.antifraud.backend.investigation.dto.request;

import com.copilote.antifraud.backend.investigation.enums.InvestigationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Changement de statut d'un dossier.
 *
 * <p>{@code resolution} est obligatoire pour les statuts de cloture quand
 * {@code investigation.require-resolution-on-close} est actif. La validation ne
 * peut pas etre exprimee par une annotation simple ici : elle depend a la fois
 * du statut demande et d'une propriete de configuration, donc elle vit dans le
 * service.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CaseStatusUpdateRequestDto {

    @NotNull(message = "Le statut cible est obligatoire")
    private InvestigationStatus status;

    /** Conclusion redigee. Exigee a la cloture, facultative sinon. */
    @Size(max = 1000, message = "1000 caracteres maximum")
    private String resolution;
}
