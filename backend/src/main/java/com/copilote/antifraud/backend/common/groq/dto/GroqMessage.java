package com.copilote.antifraud.backend.common.groq.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * Un message de la conversation, au format attendu par l'API.
 *
 * <h2>Un record avec quatre champs dont trois presque toujours nuls</h2>
 * <p>C'est la forme de l'API OpenAI, que Groq reprend. Les quatre roles n'ont
 * pas la meme structure et les melanger dans un seul type est le choix de l'API,
 * pas le mien :</p>
 * <ul>
 *   <li>{@code system} et {@code user} : {@code role} + {@code content} ;</li>
 *   <li>{@code assistant} demandant des outils : {@code content} NUL et
 *       {@code toolCalls} rempli ;</li>
 *   <li>{@code tool} : {@code content} = resultat, et {@code toolCallId}
 *       OBLIGATOIRE.</li>
 * </ul>
 *
 * <p>{@code @JsonInclude(NON_NULL)} n'est pas cosmetique : envoyer
 * {@code "tool_calls": null} sur un message utilisateur fait rejeter la requete
 * en 400 par l'API. C'est l'erreur la plus courante quand on ecrit ce client a
 * la main.</p>
 *
 * <h2>Le message d'outil doit renvoyer le MEME toolCallId</h2>
 * <p>C'est ce qui apparie une reponse a sa demande. Quand le modele demande
 * trois outils dans le meme tour, trois messages {@code tool} doivent suivre,
 * chacun portant l'identifiant de SA demande. Un identifiant errone, et le
 * modele lit le resultat du mauvais outil : il repondra avec conviction en
 * s'appuyant sur les chiffres d'une autre transaction.</p>
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record GroqMessage(

        /** {@code system}, {@code user}, {@code assistant} ou {@code tool}. */
        String role,

        /**
         * Texte du message.
         *
         * <p>Nul quand l'assistant ne fait que demander des outils. Nul aussi
         * possible sur un message d'outil dont le resultat est vide — mais dans
         * ce cas il faut envoyer une chaine explicite du type
         * {@code {"error":"..."}} plutot que {@code null} : un contenu nul laisse
         * le modele deviner ce qui s'est passe, et il devine mal.</p>
         */
        String content,

        /** Outils demandes par l'assistant. Uniquement sur le role assistant. */
        @JsonProperty("tool_calls") List<GroqToolCall> toolCalls,

        /** Identifiant de la demande a laquelle ce message repond. Role tool uniquement. */
        @JsonProperty("tool_call_id") String toolCallId
) {

    public static GroqMessage system(String content) {
        return new GroqMessage("system", content, null, null);
    }

    public static GroqMessage user(String content) {
        return new GroqMessage("user", content, null, null);
    }

    public static GroqMessage assistant(String content) {
        return new GroqMessage("assistant", content, null, null);
    }

    /**
     * Message d'assistant demandant des outils.
     *
     * <p>Ce message doit etre RENVOYE tel quel dans la requete suivante, avant
     * les messages d'outils. L'omettre casse l'appariement : le modele recoit
     * des reponses a des questions qu'il ne voit plus avoir posees, et l'API
     * rejette la requete.</p>
     */
    public static GroqMessage assistantToolCalls(String content, List<GroqToolCall> toolCalls) {
        return new GroqMessage("assistant", content, toolCalls, null);
    }

    /** Resultat d'un outil, appaire par {@code toolCallId}. */
    public static GroqMessage tool(String toolCallId, String content) {
        return new GroqMessage("tool", content, null, toolCallId);
    }
}