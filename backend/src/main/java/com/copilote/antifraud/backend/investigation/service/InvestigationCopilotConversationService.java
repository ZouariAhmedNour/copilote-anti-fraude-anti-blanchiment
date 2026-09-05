package com.copilote.antifraud.backend.investigation.service;

import com.copilote.antifraud.backend.investigation.dto.response.CopilotAnswerResponseDto;
import com.copilote.antifraud.backend.investigation.dto.response.CopilotMessageDto;
import com.copilote.antifraud.backend.investigation.dto.response.CopilotStatusResponseDto;

import java.util.List;

/**
 * Conversation persistee entre un analyste et le copilote, sur un dossier.
 *
 * <h2>La frontiere avec {@code InvestigationCopilotService}</h2>
 * <p>{@code InvestigationCopilotService} orchestre le modele : il ne sait rien de
 * la base de donnees, prend un historique en parametre et rend un resultat. Ce
 * service-ci est la moitie manquante : il charge l'historique, appelle
 * l'orchestration, et ecrit la trace. La separation permet de tester la boucle de
 * tool calling sans base, et de changer de stockage sans toucher au prompt.</p>
 */
public interface InvestigationCopilotConversationService {

    /**
     * Etat du copilote pour un dossier : disponibilite, modele, outils, volume.
     *
     * <p>Ne leve pas si le copilote est desactive — c'est justement l'information
     * demandee.</p>
     */
    CopilotStatusResponseDto getStatus(Long caseId);

    /**
     * Pose une question au copilote et persiste le tour complet.
     *
     * @param caseId   dossier concerne, impose par l'URL
     * @param question question de l'analyste
     * @param author   identite issue du jeton, jamais d'un parametre client
     * @return la reponse et les lignes persistees de ce tour
     */
    CopilotAnswerResponseDto ask(Long caseId, String question, String author);

    /** Conversation complete d'un dossier, lignes d'outils incluses, du plus ancien au plus recent. */
    List<CopilotMessageDto> getConversation(Long caseId);

    /**
     * Efface la conversation d'un dossier.
     *
     * @return le nombre de lignes supprimees
     */
    int resetConversation(Long caseId, String author);
}
