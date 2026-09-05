package com.copilote.antifraud.backend.common.groq.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Declaration d'un outil offert au modele.
 *
 * <h2>Le schema est ce que le modele lit pour decider</h2>
 * <p>Il n'y a pas de documentation separee : la {@code description} de la
 * fonction et celles de ses parametres sont la SEULE chose qui indique au modele
 * quand appeler cet outil et ce qu'il obtiendra. Une description vague produit un
 * modele qui appelle au hasard, ou qui n'appelle pas et repond de memoire — donc
 * qui invente. C'est le point ou l'effort de redaction paie le plus.</p>
 *
 * <h2>Pourquoi des Map et pas des records typés</h2>
 * <p>JSON Schema est recursif et faiblement type : {@code properties} contient
 * des objets de formes differentes selon le type declare. Le modeliser en records
 * demanderait une dizaine de classes pour produire le meme JSON. Les fabriques
 * ci-dessous couvrent les besoins reels du copilote — un entier, une chaine, un
 * booleen — et gardent les appelants lisibles.</p>
 *
 * <p>{@code LinkedHashMap} et non {@code Map.of} : l'ordre des proprietes est
 * conserve, ce qui rend le JSON emis stable d'un demarrage a l'autre. Utile pour
 * comparer deux traces d'appel, impossible avec une {@code Map} non ordonnee.</p>
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record GroqTool(String type, GroqFunctionSchema function) {

    /** Description d'une fonction au format JSON Schema. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record GroqFunctionSchema(
            String name,
            String description,
            Map<String, Object> parameters
    ) { }

    public static GroqTool function(String name, String description, Map<String, Object> parameters) {
        return new GroqTool("function", new GroqFunctionSchema(name, description, parameters));
    }

    /**
     * Outil sans parametre.
     *
     * <p>{@code properties} vide et non absent : certains fournisseurs rejettent
     * un schema d'objet sans cette cle. Un outil sans parametre est aussi le plus
     * sur — rien a valider, rien a detourner.</p>
     */
    public static Map<String, Object> noParameters() {
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", new LinkedHashMap<String, Object>());
        return schema;
    }

    /** Constructeur de schema d'objet, pour garder les outils lisibles. */
    public static SchemaBuilder object() {
        return new SchemaBuilder();
    }

    public static final class SchemaBuilder {

        private final Map<String, Object> properties = new LinkedHashMap<>();
        private final List<String> required = new java.util.ArrayList<>();

        /**
         * Parametre entier.
         *
         * <p>{@code minimum} est transmis au modele, mais ne le contraint PAS :
         * rien n'empeche un modele de renvoyer {@code -1}. Le schema est une
         * indication, la validation reste cote serveur. Le declarer sert
         * surtout a reduire la frequence des valeurs absurdes.</p>
         */
        public SchemaBuilder integer(String name, String description, boolean isRequired,
                                     Integer minimum, Integer maximum) {
            Map<String, Object> property = new LinkedHashMap<>();
            property.put("type", "integer");
            property.put("description", description);
            if (minimum != null) property.put("minimum", minimum);
            if (maximum != null) property.put("maximum", maximum);
            properties.put(name, property);
            if (isRequired) required.add(name);
            return this;
        }

        public SchemaBuilder string(String name, String description, boolean isRequired) {
            Map<String, Object> property = new LinkedHashMap<>();
            property.put("type", "string");
            property.put("description", description);
            properties.put(name, property);
            if (isRequired) required.add(name);
            return this;
        }

        /**
         * Parametre a valeurs fermees.
         *
         * <p>Preferer systematiquement a {@code string} quand l'ensemble des
         * valeurs est connu : le modele s'y tient dans la grande majorite des
         * cas, ce qui elimine une classe entiere de valeurs a rejeter.</p>
         */
        public SchemaBuilder enumeration(String name, String description, boolean isRequired,
                                         List<String> values) {
            Map<String, Object> property = new LinkedHashMap<>();
            property.put("type", "string");
            property.put("description", description);
            property.put("enum", values);
            properties.put(name, property);
            if (isRequired) required.add(name);
            return this;
        }

        public SchemaBuilder bool(String name, String description, boolean isRequired) {
            Map<String, Object> property = new LinkedHashMap<>();
            property.put("type", "boolean");
            property.put("description", description);
            properties.put(name, property);
            if (isRequired) required.add(name);
            return this;
        }

        public Map<String, Object> build() {
            Map<String, Object> schema = new LinkedHashMap<>();
            schema.put("type", "object");
            schema.put("properties", properties);
            if (!required.isEmpty()) {
                schema.put("required", List.copyOf(required));
            }
            // Interdit au modele d'inventer des parametres supplementaires. Il
            // les inventerait sinon, et ils seraient silencieusement ignores :
            // le modele croirait avoir filtre alors que l'outil renvoie tout.
            schema.put("additionalProperties", false);
            return schema;
        }
    }
}