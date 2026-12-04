package com.copilote.antifraud.backend.common.groq.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * Reponse de {@code POST /chat/completions}.
 *
 * <p>Deserialisation TOLERANTE partout : le fournisseur ajoute des champs sans
 * preavis, et un mode strict casserait le copilote un matin sans qu'une seule
 * ligne du projet n'ait change.</p>
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GroqChatResponse(

        String id,
        String model,
        List<Choice> choices,
        Usage usage
) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Choice(

            Integer index,

            GroqMessage message,

            /**
             * Pourquoi la generation s'est arretee.
             *
             * <p>Trois valeurs a distinguer absolument.</p>
             *
             * <p>{@code stop} : reponse complete, cas normal.</p>
             *
             * <p>{@code tool_calls} : le modele demande des outils. C'est la
             * condition de poursuite de la boucle.</p>
             *
             * <p>{@code length} : le plafond de tokens a coupe la generation au
             * milieu d'une phrase. La reponse est INCOMPLETE et doit etre
             * signalee comme telle a l'analyste — une synthese de dossier
             * tronquee juste avant sa conclusion est exactement le genre de
             * chose qu'on ne doit pas lui laisser prendre pour un texte fini.</p>
             */
            @JsonProperty("finish_reason") String finishReason
    ) { }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Usage(
            @JsonProperty("prompt_tokens") Integer promptTokens,
            @JsonProperty("completion_tokens") Integer completionTokens,
            @JsonProperty("total_tokens") Integer totalTokens
    ) { }

    /** Premier choix, ou {@code null} si la reponse est vide. */
    public Choice firstChoice() {
        return choices == null || choices.isEmpty() ? null : choices.get(0);
    }

    public GroqMessage firstMessage() {
        Choice choice = firstChoice();
        return choice == null ? null : choice.message();
    }

    /** Le modele demande-t-il au moins un outil ? */
    public boolean requestsTools() {
        GroqMessage message = firstMessage();
        return message != null && message.toolCalls() != null && !message.toolCalls().isEmpty();
    }

    /** Outils demandes, liste vide si aucun. Jamais {@code null}. */
    public List<GroqToolCall> toolCalls() {
        GroqMessage message = firstMessage();
        return message == null || message.toolCalls() == null ? List.of() : message.toolCalls();
    }

    /** Texte de la reponse, ou {@code null} si le modele n'a demande que des outils. */
    public String text() {
        GroqMessage message = firstMessage();
        return message == null ? null : message.content();
    }

    public String finishReason() {
        Choice choice = firstChoice();
        return choice == null ? null : choice.finishReason();
    }

    /** La reponse a-t-elle ete coupee par le plafond de tokens ? */
    public boolean truncated() {
        return "length".equals(finishReason());
    }
}