package com.copilote.antifraud.backend.common.groq.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * Charge d'un appel a {@code POST /chat/completions}.
 *
 * <p>{@code @JsonInclude(NON_NULL)} est ici une condition de fonctionnement, pas
 * une propreté : envoyer {@code "tools": null} fait rejeter la requete en 400.
 * Le dernier tour de la boucle de tool calling envoie justement la conversation
 * SANS outils, pour forcer une reponse en texte — les deux champs doivent alors
 * disparaitre de la charge, pas valoir {@code null}.</p>
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record GroqChatRequest(

        String model,

        List<GroqMessage> messages,

        Double temperature,

        @JsonProperty("max_tokens") Integer maxTokens,

        /** Outils offerts. Absent pour interdire tout appel d'outil. */
        List<GroqTool> tools,

        /**
         * Politique d'appel d'outil.
         *
         * <p>{@code "auto"} laisse le modele decider, ce qui est ce qu'on veut :
         * une question comme « bonjour » ne doit declencher aucune lecture de
         * base. {@code "none"} interdit les outils. {@code "required"} force au
         * moins un appel — utile pour un usage tres cadre, jamais pour une
         * conversation.</p>
         *
         * <p>Ne doit etre renseigne QUE si {@code tools} l'est aussi.</p>
         */
        @JsonProperty("tool_choice") String toolChoice,

        /**
         * Toujours {@code false} dans ce projet.
         *
         * <p>Le streaming imposerait un canal SSE de bout en bout, alors que la
         * boucle de tool calling doit de toute facon attendre la reponse
         * complete pour savoir si des outils sont demandes. Le gain d'affichage
         * ne compenserait pas la complexite ajoutee, dans les deux couches.</p>
         */
        Boolean stream
) {

    /** Tour avec outils : le modele peut demander des lectures. */
    public static GroqChatRequest withTools(String model, List<GroqMessage> messages,
                                            double temperature, int maxTokens,
                                            List<GroqTool> tools) {
        return new GroqChatRequest(model, messages, temperature, maxTokens,
                tools, "auto", false);
    }

    /**
     * Tour SANS outils : le modele doit repondre en texte.
     *
     * <p>C'est ainsi qu'on termine la boucle quand le plafond d'iterations est
     * atteint. Sans ce garde-fou, un modele qui redemande indefiniment le meme
     * outil bouclerait jusqu'au timeout, en facturant chaque tour.</p>
     */
    public static GroqChatRequest withoutTools(String model, List<GroqMessage> messages,
                                               double temperature, int maxTokens) {
        return new GroqChatRequest(model, messages, temperature, maxTokens,
                null, null, false);
    }
}