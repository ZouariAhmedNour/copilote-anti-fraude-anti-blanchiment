package com.copilote.antifraud.backend.investigation.enums;


/**
 * Role d'un message dans la conversation avec le copilote.
 *
 * <p>Les quatre valeurs correspondent aux roles du protocole de chat
 * compatible OpenAI que Groq expose. {@code apiValue} est la forme envoyee sur
 * le fil : l'API attend {@code "user"} en minuscules, la base stocke
 * {@code USER}. Le mapping est explicite plutot que confie a un
 * {@code toLowerCase()}, pour que le jour ou un role de l'API ne suit plus
 * cette regle, il n'y ait qu'un seul endroit a corriger.</p>
 */
public enum MessageRole {

    /** Consignes de cadrage. Non persistees comme historique : reconstruites a chaque appel. */
    SYSTEM("system"),

    /** Question de l'analyste. */
    USER("user"),

    /** Reponse du modele, ou demande d'appel d'outil. */
    ASSISTANT("assistant"),

    /** Resultat d'un outil execute localement, renvoye au modele. */
    TOOL("tool");

    private final String apiValue;

    MessageRole(String apiValue) {
        this.apiValue = apiValue;
    }

    /** Valeur attendue par l'API Groq dans le champ {@code role}. */
    public String getApiValue() {
        return apiValue;
    }
}
