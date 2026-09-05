package com.copilote.antifraud.backend.investigation.copilot.tool;

import com.copilote.antifraud.backend.common.groq.dto.GroqTool;
import com.fasterxml.jackson.databind.JsonNode;

/**
 * Un outil que le copilote peut appeler.
 *
 * <h2>Le contrat en trois methodes</h2>
 * <p>{@link #name()} est l'identifiant envoye au modele. {@link #definition()}
 * decrit l'outil et ses parametres, au format attendu par {@code GroqClient}.
 * {@link #execute(Long, JsonNode)} fait le travail, cadre au dossier passe en
 * premier argument.</p>
 *
 * <h2>{@code caseId} est un parametre de la methode, jamais du schema JSON</h2>
 * <p>C'est la decision de securite centrale de tout ce lot. Le dossier vient du
 * chemin HTTP, donc du dossier que l'analyste a reellement ouvert et sur lequel
 * {@code @PreAuthorize} a deja statue. Si {@code caseId} figurait dans le schema
 * des parametres, le MODELE le choisirait — et un modele influence par du texte
 * hostile glisse dans le champ {@code motif} d'une transaction pourrait
 * demander le dossier d'un autre client. Aucun outil ne doit donc jamais
 * declarer de parametre {@code case_id}.</p>
 *
 * <h2>Aucun outil n'ecrit</h2>
 * <p>Volontaire et structurel. Le copilote resume, explique, recommande. Poser
 * un verdict, affecter ou cloturer reste un acte humain tracable. Un outil
 * d'ecriture ferait aussi de l'injection de prompt une faille exploitable au
 * lieu d'une nuisance : le pire qu'un motif hostile puisse obtenir aujourd'hui,
 * c'est une lecture refusee.</p>
 *
 * <h2>Un echec d'outil n'est pas une exception</h2>
 * <p>{@link #execute} renvoie une chaine, y compris pour dire « argument
 * invalide » ou « transaction hors dossier ». Ce texte repart au modele comme
 * resultat d'outil.</p>
 */
public interface CopilotTool {

    /**
     * Nom expose au modele.
     *
     * <p>En {@code snake_case} et stable dans le temps : il est persiste dans
     * la trace de conversation, donc le renommer rend illisibles les traces
     * des dossiers passes.</p>
     */
    String name();

    /** Declaration envoyee au modele : description et schema des parametres. */
    GroqTool definition();

    /**
     * Execute l'outil.
     *
     * @param caseId    dossier en cours, impose par le serveur
     * @param arguments arguments produits par le modele, deja parses. Jamais
     *                  {@code null} : un objet JSON vide est passe quand le
     *                  modele n'en fournit aucun
     * @return le resultat destine au modele, en texte ou JSON compact. Jamais
     *         {@code null}, jamais de PII
     */
    String execute(Long caseId, JsonNode arguments);
}