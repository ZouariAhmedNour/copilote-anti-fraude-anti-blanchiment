package com.copilote.antifraud.backend.investigation.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Affectation d'un dossier a un analyste. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CaseAssignRequestDto {

    /**
     * {@code preferred_username} de l'analyste, tel qu'il apparait dans
     * Keycloak. Chaine libre et non identifiant : le champ correspondant en base
     * doit survivre a la suppression du compte pour que la piste d'audit tienne.
     */
    @NotBlank(message = "Le destinataire de l'affectation est obligatoire")
    @Size(max = 150, message = "150 caracteres maximum")
    private String assignee;
}
