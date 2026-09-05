package com.copilote.antifraud.backend.investigation.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Question posee au copilote sur un dossier.
 *
 * <p>Le {@code caseId} n'est PAS dans le corps : il vient du chemin de l'URL,
 * ou Spring Security l'a deja vu passer. Un identifiant de dossier dans le corps
 * serait un second chemin d'acces au meme objet, plus difficile a auditer.</p>
 *
 * <p>La borne de 2000 caracteres est doublee cote service par
 * {@code investigation.copilot.max-question-length} : ici elle produit un 400
 * propre avec un message de champ, la-bas elle protege le budget de tokens meme
 * si le service est appele autrement qu'en HTTP.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CopilotAskRequestDto {

    @NotBlank(message = "La question est obligatoire")
    @Size(max = 2000, message = "2000 caracteres maximum")
    private String question;
}
