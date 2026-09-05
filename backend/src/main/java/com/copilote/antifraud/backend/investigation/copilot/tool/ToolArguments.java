package com.copilote.antifraud.backend.investigation.copilot.tool;

import com.fasterxml.jackson.databind.JsonNode;

/**
 * Lecture defensive des arguments produits par le modele.
 *
 * <h2>Pourquoi une classe utilitaire pour trois lignes</h2>
 * <p>Parce que les arguments d'un appel d'outil ne sont pas des donnees de
 * confiance : ils sortent d'un modele de langage, qui produit du JSON
 * approximatif plus souvent qu'on ne le croit. Les cas reellement observes :
 * l'identifiant en chaine ({@code "42"}) plutot qu'en entier, un champ absent
 * alors qu'il est declare {@code required}, une variante de nom
 * ({@code transactionId} au lieu de {@code transaction_id}), ou {@code null}
 * explicite.</p>
 *
 * <p>Un {@code arguments.get("transaction_id").asLong()} ecrit naivement casse
 * en {@code NullPointerException} sur le deuxieme cas, et renvoie
 * silencieusement {@code 0} sur le premier — donc une lecture refusee
 * incomprehensible pour l'analyste. Centraliser la tolerance ici evite de
 * repeter la meme defense dans chaque outil, et surtout d'en oublier une.</p>
 */
public final class ToolArguments {

    private ToolArguments() {
    }

    /**
     * Lit un entier long, en tolerant la forme chaine et la variante
     * {@code camelCase} du nom.
     *
     * @return la valeur, ou {@code null} si elle est absente ou illisible —
     *         a l'appelant de renvoyer un message d'erreur au modele
     */
    public static Long readLong(JsonNode arguments, String field) {
        if (arguments == null) {
            return null;
        }

        JsonNode node = arguments.get(field);
        if (node == null || node.isNull()) {
            node = arguments.get(toCamelCase(field));
        }
        if (node == null || node.isNull()) {
            return null;
        }

        if (node.canConvertToLong()) {
            return node.asLong();
        }
        // Le modele produit regulierement "42" au lieu de 42.
        if (node.isTextual()) {
            try {
                return Long.parseLong(node.asText().trim());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    /** {@code transaction_id} devient {@code transactionId}. */
    private static String toCamelCase(String snake) {
        StringBuilder sb = new StringBuilder(snake.length());
        boolean upperNext = false;
        for (char ch : snake.toCharArray()) {
            if (ch == '_') {
                upperNext = true;
                continue;
            }
            sb.append(upperNext ? Character.toUpperCase(ch) : ch);
            upperNext = false;
        }
        return sb.toString();
    }
}
