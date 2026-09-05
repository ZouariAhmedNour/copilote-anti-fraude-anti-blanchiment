package com.copilote.antifraud.backend.investigation.copilot.tool;

import com.copilote.antifraud.backend.common.groq.dto.GroqTool;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Indexe tous les {@link CopilotTool} par nom, pour le dispatch dans la boucle
 * de tool calling.
 *
 * <h2>Ajouter un outil ne demande aucune modification ici</h2>
 * <p>Spring injecte automatiquement tous les {@code @Component implements
 * CopilotTool} dans la {@code List<CopilotTool>} du constructeur. Un sixieme
 * outil annote {@code @Component} apparait donc dans le registre au prochain
 * demarrage, declare au modele et dispatchable, sans toucher a cette classe.</p>
 *
 * <h2>Pourquoi un TYPE et non un bean {@code Map<String, CopilotTool>}</h2>
 * <p>Ce registre exposait auparavant un {@code @Bean Map<String, CopilotTool>}
 * que le service injectait directement. Cela ne pouvait pas fonctionner : quand
 * une dependance est declaree {@code Map<String, T>}, Spring ne cherche PAS un
 * bean de ce type, il collecte tous les beans de type {@code T} et les indexe
 * par NOM DE BEAN. Le service recevait donc
 * {@code {getCaseSummaryTool=..., listCaseAlertsTool=...}} et le bean explicite
 * etait purement ignore.</p>
 *
 * <p>La consequence etait invisible au demarrage et totale a l'execution :
 * {@code get("get_case_summary")} renvoyait {@code null}, donc CHAQUE appel
 * d'outil repondait « outil inconnu » au modele, et la liste renvoyee au front
 * affichait des noms de classes Java. Le contexte demarrait sans le moindre
 * avertissement — le pire profil de defaut possible.</p>
 *
 * <p>Un type nomme supprime le probleme a la racine : {@code CopilotToolRegistry}
 * n'est pas une collection generique, aucune resolution automatique ne peut s'y
 * substituer.</p>
 */
@Component
@Slf4j
public class CopilotToolRegistry {

    private final Map<String, CopilotTool> byName;
    private final List<String> names;
    private final List<GroqTool> definitions;

    public CopilotToolRegistry(List<CopilotTool> tools) {

        /*
         * LinkedHashMap alimentee par nom trie, et non Collectors.toMap.
         *
         * Deux raisons. D'abord l'ordre : une HashMap donne un ordre d'iteration
         * dependant des hashcodes, donc les declarations d'outils partiraient au
         * modele dans un ordre potentiellement different d'un demarrage a
         * l'autre. Un prompt qui change sans qu'aucun code n'ait change rend
         * toute comparaison de reponses impossible, et fait perdre le benefice
         * du cache de prompt cote fournisseur.
         *
         * Ensuite le message d'erreur : sur deux outils de meme nom,
         * Collectors.toMap leve un IllegalStateException « Duplicate key » qui
         * ne nomme ni les classes fautives ni le nom en cause. Ici le demarrage
         * echoue aussi — c'est voulu, un nom en double signifie qu'un outil en
         * masque un autre — mais en disant exactement quoi corriger.
         */
        Map<String, CopilotTool> index = new LinkedHashMap<>();
        tools.stream()
                .sorted((left, right) -> String.valueOf(left.name()).compareTo(String.valueOf(right.name())))
                .forEach(tool -> {
                    String name = tool.name();
                    if (name == null || name.isBlank()) {
                        throw new IllegalStateException(
                                "Outil copilote sans nom : " + tool.getClass().getName());
                    }
                    CopilotTool previous = index.put(name, tool);
                    if (previous != null) {
                        throw new IllegalStateException(
                                "Deux outils copilote portent le nom « " + name + " » : "
                                        + previous.getClass().getName() + " et "
                                        + tool.getClass().getName()
                                        + ". Le nom d'un outil doit etre unique.");
                    }
                });

        /*
         * Collections.unmodifiableMap et NON Map.copyOf.
         *
         * Map.copyOf ne conserve pas l'ordre d'iteration : il renvoie une map
         * immuable dont l'ordre est explicitement non specifie. Tout le travail
         * de tri ci-dessus serait donc perdu au moment meme de le figer.
         */
        this.byName = Collections.unmodifiableMap(index);
        this.names = List.copyOf(index.keySet());
        // Les definitions sont figees une fois pour toutes : elles ne dependent
        // ni du dossier ni de la question, les recalculer a chaque appel HTTP
        // serait du travail pur perte.
        this.definitions = index.values().stream().map(CopilotTool::definition).toList();

        log.info("Copilote investigation : {} outil(s) enregistre(s) : {}", byName.size(), names);
    }

    /** L'outil de ce nom, ou {@code null} si le modele en a invente un. */
    public CopilotTool find(String name) {
        return name == null ? null : byName.get(name);
    }

    /** Declarations a envoyer au modele, dans un ordre stable. */
    public List<GroqTool> definitions() {
        return definitions;
    }

    /** Noms des outils, tries. Sert au diagnostic et a l'affichage front. */
    public List<String> names() {
        return names;
    }

    /** Noms connus, pour le message renvoye au modele sur un outil inconnu. */
    public Set<String> knownNames() {
        return byName.keySet();
    }

    public int size() {
        return byName.size();
    }
}
