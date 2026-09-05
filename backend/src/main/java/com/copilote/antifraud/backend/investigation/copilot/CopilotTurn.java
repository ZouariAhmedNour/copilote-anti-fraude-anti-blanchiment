package com.copilote.antifraud.backend.investigation.copilot;

import java.util.List;

/**
 * Resultat complet d'un tour de conversation avec le copilote.
 *
 * <h2>Pourquoi {@code ask(...)} ne renvoie plus un {@code String}</h2>
 * <p>L'entite {@code InvestigationMessage} porte des colonnes {@code model},
 * {@code promptTokens}, {@code completionTokens}, {@code latencyMs},
 * {@code finishReason}, {@code toolName}, {@code toolArguments} et
 * {@code toolCalls}. Une signature qui ne rend qu'un texte rendait ces colonnes
 * impossibles a remplir : la trace des outils, qui est justement ce qui permet a
 * l'analyste de verifier que le copilote n'a rien invente, etait produite dans
 * la boucle puis jetee a la sortie.</p>
 *
 * <p>Ce record est donc le contrat entre l'orchestration (qui SAIT ce qui s'est
 * passe) et la couche de persistance (qui doit l'ecrire). Ce n'est pas un DTO
 * d'API : il ne sort jamais tel quel du backend.</p>
 *
 * @param answer           reponse textuelle finale, jamais {@code null} ni vide
 * @param model            modele reellement utilise, tel que renvoye par le fournisseur
 * @param promptTokens     tokens d'entree CUMULES sur tous les appels du tour
 * @param completionTokens tokens de sortie CUMULES sur tous les appels du tour
 * @param latencyMs        duree totale du tour, boucle d'outils incluse
 * @param finishReason     raison d'arret du DERNIER appel ({@code stop}, {@code length}...)
 * @param truncated        vrai si la reponse a ete coupee par le plafond de tokens
 * @param rounds           nombre d'appels au modele reellement effectues
 * @param toolInvocations  outils appeles, dans l'ordre chronologique. Jamais {@code null}
 */
public record CopilotTurn(
        String answer,
        String model,
        int promptTokens,
        int completionTokens,
        int latencyMs,
        String finishReason,
        boolean truncated,
        int rounds,
        List<ToolInvocation> toolInvocations) {

    /**
     * Un appel d'outil et son resultat.
     *
     * <p>{@code result} est conserve integralement : c'est la piece justificative
     * de la reponse du modele. Si l'analyste doute d'une affirmation, c'est ici
     * qu'il lit la donnee brute que le modele avait sous les yeux.</p>
     *
     * @param toolCallId identifiant emis par le fournisseur, sert a apparier appel et resultat
     * @param toolName   nom de l'outil, ou le nom demande s'il etait inconnu
     * @param arguments  arguments JSON bruts tels que produits par le modele
     * @param result     texte renvoye par l'outil, y compris un message d'erreur
     * @param failed     vrai si l'outil n'a pas pu repondre (inconnu, arguments invalides, echec)
     */
    public record ToolInvocation(
            String toolCallId,
            String toolName,
            String arguments,
            String result,
            boolean failed) {
    }

    /** Les noms des outils appeles, pour le log. Ne contient aucune donnee metier. */
    public List<String> toolNames() {
        return toolInvocations.stream().map(ToolInvocation::toolName).toList();
    }

    public int totalTokens() {
        return promptTokens + completionTokens;
    }
}
