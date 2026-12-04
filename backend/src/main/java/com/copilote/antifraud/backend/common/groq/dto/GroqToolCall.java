package com.copilote.antifraud.backend.common.groq.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Demande d'appel d'outil emise par le modele.
 *
 * <h2>{@code arguments} est une CHAINE de JSON, pas un objet</h2>
 * <p>Ce n'est pas une bizarrerie de ce code : l'API renvoie litteralement
 * {@code "arguments": "{\"transactionId\":18}"}. Deux consequences pratiques.</p>
 *
 * <p>La premiere est technique : il faut deserialiser cette chaine dans un
 * second temps. Le faire ici obligerait ce record a connaitre le schema de
 * chaque outil, alors qu'il doit rester ignorant du domaine.</p>
 *
 * <p>La seconde est une question de securite, et elle est plus importante.
 * <b>Cette chaine est du contenu genere : elle n'est pas fiable.</b> Le modele
 * peut renvoyer un JSON invalide, un champ manquant, un type inattendu, ou un
 * identifiant qui appartient a un autre dossier. Ce dernier cas n'est pas
 * theorique : le champ {@code motif} d'une transaction est du texte libre saisi
 * par le donneur d'ordre, donc une surface d'injection de prompt. Une
 * instruction glissee dedans peut amener le modele a demander
 * {@code get_transaction_details(transactionId: 999)}.</p>
 *
 * <p>C'est pourquoi tout outil qui recoit un identifiant doit le VERIFIER contre
 * le dossier en cours, via
 * {@code InvestigationCaseAlertRepository.existsByCaseIdAndTransactionId}. Le
 * modele propose ; le serveur autorise.</p>
 *
 * <p>{@code @JsonIgnoreProperties(ignoreUnknown = true)} sur tous les records de
 * reponse : le fournisseur ajoute des champs sans preavis, et une deserialisation
 * stricte casserait le copilote un matin sans qu'aucun code n'ait change.</p>
 */
@JsonIgnoreProperties(ignoreUnknown = true)
@JsonInclude(JsonInclude.Include.NON_NULL)
public record GroqToolCall(

        /** Identifiant a reporter dans le message {@code tool} de reponse. */
        String id,

        /** Toujours {@code "function"} aujourd'hui. */
        String type,

        GroqFunctionCall function
) {

    /** Nom et arguments de la fonction demandee. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record GroqFunctionCall(

            /**
             * Nom de l'outil.
             *
             * <p>Vient du modele, donc a valider contre le registre : un modele
             * peut inventer un nom d'outil qui n'existe pas, surtout si la
             * conversation est longue.</p>
             */
            String name,

            /** Arguments JSON, SOUS FORME DE CHAINE. Voir le javadoc de classe. */
            String arguments
    ) { }

    /** Nom de l'outil demande, ou {@code null} si la charge est incomplete. */
    public String toolName() {
        return function == null ? null : function.name();
    }

    /** Arguments bruts, ou {@code "{}"} si absents — jamais {@code null}. */
    public String rawArguments() {
        if (function == null || function.arguments() == null || function.arguments().isBlank()) {
            return "{}";
        }
        return function.arguments();
    }
}