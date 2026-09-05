package com.copilote.antifraud.backend.investigation.dto.response;

import com.copilote.antifraud.backend.investigation.enums.MessageRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Un message de la conversation copilote, tel qu'affiche a l'analyste.
 *
 * <h2>Les lignes d'outil sont des messages a part entiere</h2>
 * <p>Un tour de conversation produit plusieurs lignes en base : la question
 * ({@code USER}), un enregistrement par outil appele ({@code TOOL}), puis la
 * reponse ({@code ASSISTANT}). Toutes remontent ici, distinguees par
 * {@code role} et regroupables par {@code turnIndex}.</p>
 *
 * <p>C'est volontaire : la trace des outils est ce qui rend la reponse du modele
 * VERIFIABLE. Un analyste qui doute d'un chiffre doit pouvoir deplier la donnee
 * brute que le copilote avait sous les yeux, sans quitter l'ecran. Masquer cette
 * trace transformerait le copilote en oracle, ce qui est exactement l'usage a
 * eviter dans un contexte ou une decision se justifie devant un regulateur.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CopilotMessageDto {

    private Long id;

    private MessageRole role;

    /**
     * Texte du message. Pour une ligne {@code TOOL}, c'est le resultat brut
     * renvoye par l'outil.
     */
    private String content;

    /**
     * Numero du tour de conversation. Toutes les lignes d'un meme echange
     * question / outils / reponse partagent la meme valeur, ce qui permet au
     * front de replier la trace sous la bonne reponse.
     */
    private Integer turnIndex;

    /** Nom de l'outil appele. Renseigne uniquement sur les lignes {@code TOOL}. */
    private String toolName;

    /** Arguments JSON produits par le modele. Uniquement sur les lignes {@code TOOL}. */
    private String toolArguments;

    /** Auteur de la question. Renseigne uniquement sur les lignes {@code USER}. */
    private String author;

    // --- Metriques, renseignees uniquement sur les lignes ASSISTANT ---

    private String model;

    private Integer promptTokens;

    private Integer completionTokens;

    private Integer latencyMs;

    /**
     * Raison d'arret du modele. {@code length} signale une reponse coupee par le
     * plafond de tokens, que le front doit signaler comme incomplete.
     */
    private String finishReason;

    private LocalDateTime createdAt;
}
