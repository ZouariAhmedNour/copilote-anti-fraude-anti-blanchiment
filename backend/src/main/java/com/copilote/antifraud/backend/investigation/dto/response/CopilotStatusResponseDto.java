package com.copilote.antifraud.backend.investigation.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Etat du copilote, lu par le front avant d'ouvrir le panneau de conversation.
 *
 * <p>Sans ce point de lecture, un backend deploye sans cle d'API se manifesterait
 * par un 503 a la premiere question de chaque analyste. L'ecran afficherait une
 * erreur rouge indiscernable d'une panne, alors qu'il s'agit d'une configuration
 * absente. Ici le front sait d'avance qu'il doit desactiver la saisie et dire
 * pourquoi.</p>
 *
 * <p><b>Aucun secret ne sort par ce DTO.</b> Le nom du modele est une information
 * de configuration publique ; la cle d'API n'y figure pas, meme tronquee, meme
 * masquee. {@code available} suffit a repondre a la seule question que le front se
 * pose vraiment.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CopilotStatusResponseDto {

    /** Vrai si une question peut aboutir maintenant. */
    private Boolean available;

    /** Modele configure, ou {@code null} si le copilote est desactive. */
    private String model;

    /** Noms des outils que le modele peut appeler sur ce dossier. */
    private List<String> tools;

    /** Longueur maximale acceptee pour une question, pour que le front borne sa saisie. */
    private Integer maxQuestionLength;

    /** Nombre de messages deja echanges sur ce dossier. */
    private Long messageCount;
}
