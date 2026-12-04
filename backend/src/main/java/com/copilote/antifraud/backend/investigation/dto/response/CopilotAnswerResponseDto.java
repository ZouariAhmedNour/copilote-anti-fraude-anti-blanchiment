package com.copilote.antifraud.backend.investigation.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Reponse du copilote a une question, avec sa trace.
 *
 * <p>Renvoyer les messages persistes du tour ({@code messages}) plutot que le
 * seul texte evite un aller-retour : le front n'a pas besoin de re-interroger
 * l'historique pour afficher la question, la trace des outils et la reponse. Il
 * ajoute simplement ces lignes a la conversation qu'il tient a l'ecran.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CopilotAnswerResponseDto {

    private Long caseId;

    /** Numero du tour qui vient d'etre joue. */
    private Integer turnIndex;

    /** Reponse textuelle finale du copilote. */
    private String answer;

    /**
     * Les lignes persistees de ce tour, dans l'ordre : la question, les appels
     * d'outils, puis la reponse.
     */
    private List<CopilotMessageDto> messages;

    /** Noms des outils reellement appeles, dans l'ordre. Vide si aucun. */
    private List<String> toolsUsed;

    private String model;

    private Integer promptTokens;

    private Integer completionTokens;

    private Integer latencyMs;

    /** Nombre d'appels au modele : 1 sans outil, davantage si le modele a itere. */
    private Integer rounds;

    /**
     * Vrai si la reponse a ete coupee par le plafond de tokens. Le front doit
     * l'afficher : une reponse tronquee peut omettre exactement la nuance qui
     * change la conclusion.
     */
    private Boolean truncated;
}
