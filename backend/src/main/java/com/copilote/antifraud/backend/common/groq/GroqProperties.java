package com.copilote.antifraud.backend.common.groq;

import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Configuration de l'acces a l'API Groq.
 *
 * <h2>La cle n'a AUCUNE valeur par defaut, et ce n'est pas un oubli</h2>
 * <p>Elle est lue depuis {@code ${GROQ_API_KEY}} et ne doit jamais apparaitre
 * dans un fichier versionne, ni dans une constante Java, ni dans un log. Une
 * cle d'API dans un depot git y reste pour toujours : meme supprimee par un
 * commit ulterieur, elle est recuperable dans l'historique, et les robots qui
 * scannent GitHub la trouvent en quelques minutes.</p>
 *
 * <p>Si la cle est absente, le demarrage ne DOIT PAS echouer : le copilote est
 * une fonction d'appoint, et une application anti-fraude doit pouvoir tourner
 * sans lui. C'est {@code enabled} qui porte cette decision — l'absence de cle le
 * force a {@code false}, et les appels au copilote repondront 503 avec un
 * message clair au lieu de partir vers une API sans identification.</p>
 *
 * <h2>Le modele est une propriete, deliberement</h2>
 * <p>Le catalogue Groq change vite : des modeles apparaissent, d'autres sont
 * retires avec quelques semaines de preavis. Un nom de modele en dur dans le
 * code transformerait une mise a jour de catalogue en livraison applicative.
 * Ici, c'est une ligne de configuration.</p>
 */
@Component
@ConfigurationProperties(prefix = "copilot.groq")
@Getter
@Setter
@Slf4j
public class GroqProperties {

    /**
     * Interrupteur general du copilote.
     *
     * <p>Force a {@code false} si la cle est absente. Sert aussi a couper le
     * copilote sans redeployer : si le fournisseur a un incident ou si la
     * facturation derape, on coupe ici et le reste de l'application continue.</p>
     */
    private boolean enabled = true;

    /**
     * Cle d'API, injectee par {@code ${GROQ_API_KEY}}.
     *
     * <p>Ne JAMAIS journaliser ce champ, ne jamais l'inclure dans une reponse
     * HTTP, ne jamais l'exposer au frontend. Le frontend parle a
     * {@code /api/v1/investigation/cases/{id}/copilot}, jamais a Groq :
     * une cle envoyee au navigateur est une cle publique.</p>
     */
    private String apiKey;

    /** Racine de l'API, sans slash final. */
    private String baseUrl = "https://api.groq.com/openai/v1";

    /**
     * Modele utilise pour la boucle de tool calling.
     *
     * <p>Doit imperativement etre un modele qui SUPPORTE le tool calling. Tous
     * ne le font pas, et un modele qui ne le supporte pas ne renvoie pas
     * d'erreur : il repond en texte libre en decrivant l'outil qu'il aurait
     * voulu appeler. Le symptome est alors un copilote qui « raconte » des
     * chiffres au lieu de les lire — c'est-a-dire qui invente. Verifie la
     * compatibilite avant de changer cette valeur.</p>
     *
     * <p>Si Groq repond 404 / {@code model_not_found}, c'est que ce modele a ete
     * retire du catalogue. C'est arrive le 2026-09-05 avec
     * {@code llama-3.3-70b-versatile}, qui etait le defaut precedent. Pour obtenir
     * la liste reellement disponible pour TA cle :</p>
     *
     * <pre>
     * curl -H "Authorization: Bearer $GROQ_API_KEY" \
     *      https://api.groq.com/openai/v1/models
     * </pre>
     *
     * <p>C'est la seule source fiable : le catalogue depend du compte et de la
     * date, pas de ce qui est ecrit dans un fichier Java. Le champ a lire dans la
     * reponse est {@code supported_features} : il doit contenir {@code "tools"}.
     * Au 2026-09-05, cinq modeles seulement le declaraient —
     * {@code openai/gpt-oss-120b}, {@code openai/gpt-oss-20b},
     * {@code openai/gpt-oss-safeguard-20b}, {@code qwen/qwen3.8-27b},
     * {@code qwen/qwen3.6-27b}. Les autres n'ont que {@code json_mode}.</p>
     */
    private String model = "openai/gpt-oss-120b";

    /**
     * Temperature. Basse a dessein.
     *
     * <p>Sur une analyse de fraude, la creativite est un defaut. On veut que
     * deux questions identiques sur le meme dossier donnent la meme reponse,
     * parce qu'un analyste qui relit une conversation doit y retrouver ce qu'il
     * a lu la premiere fois. Une valeur elevee produirait aussi plus
     * d'inventions dans les chiffres, ce qui est le pire des defauts ici.</p>
     */
    private double temperature = 0.2;

    /** Plafond de tokens generes par reponse. Borne le cout et la longueur. */
    private int maxTokens = 1024;

    /**
     * Delai maximal d'UN appel HTTP, en millisecondes.
     *
     * <p>Un thread servlet attend pendant tout ce temps. Sans borne dure, un
     * fournisseur qui ne repond plus immobiliserait progressivement tous les
     * threads du serveur, et c'est l'application entiere — pas seulement le
     * copilote — qui cesserait de repondre. Ce timeout est ce qui contient la
     * panne au copilote.</p>
     */
    private long timeoutMs = 30_000;

    /** Delai d'etablissement de la connexion TCP, en millisecondes. */
    private int connectTimeoutMs = 5_000;

    /**
     * Nombre de tentatives supplementaires apres un echec TRANSITOIRE.
     *
     * <p>Ne s'applique qu'aux 429 et aux 5xx. Un 400 ou un 401 est definitif :
     * le rejouer donnerait trois fois la meme erreur en trois fois le temps.</p>
     */
    private int maxRetries = 2;

    /** Attente avant la premiere reprise, doublee a chaque tentative. */
    private long retryBackoffMs = 800;

    /**
     * Taille maximale d'une reponse HTTP acceptee, en octets.
     *
     * <p>Le defaut de WebClient est de 256 Ko, ce qui suffirait ici. On le fixe
     * explicitement pour que le jour ou quelqu'un monte {@code maxTokens},
     * l'echec soit une erreur de configuration lisible et non un
     * {@code DataBufferLimitException} au milieu d'une conversation.</p>
     */
    private int maxResponseBytes = 2 * 1024 * 1024;

    @PostConstruct
    void validate() {
        if (apiKey == null || apiKey.isBlank()) {
            // On NE leve PAS : voir le javadoc de classe. Le copilote se coupe,
            // l'application anti-fraude continue.
            enabled = false;
            log.warn("copilot.groq.api-key absente : le copilote est DESACTIVE. "
                    + "Renseigne la variable d'environnement GROQ_API_KEY pour l'activer. "
                    + "Les appels au copilote repondront 503.");
            return;
        }
        if (!enabled) {
            log.warn("copilot.groq.enabled=false : le copilote est desactive alors qu'une "
                    + "cle est presente.");
            return;
        }
        if (model == null || model.isBlank()) {
            throw new IllegalStateException("copilot.groq.model est obligatoire");
        }
        if (temperature < 0 || temperature > 2) {
            throw new IllegalStateException("copilot.groq.temperature doit etre entre 0 et 2");
        }
        if (maxTokens < 1) {
            throw new IllegalStateException("copilot.groq.max-tokens doit etre >= 1");
        }
        if (timeoutMs < 1000) {
            throw new IllegalStateException("copilot.groq.timeout-ms doit etre >= 1000");
        }
        if (maxRetries < 0) {
            throw new IllegalStateException("copilot.groq.max-retries doit etre >= 0");
        }

        // Trace de demarrage volontairement SANS la cle, meme tronquee : un
        // prefixe de cle suffit a identifier un compte, et les six premiers
        // caracteres reduisent l'espace de recherche d'un attaquant.
        log.info("Copilote Groq actif : modele={}, temperature={}, timeout={} ms, "
                        + "tentatives supplementaires={}",
                model, temperature, timeoutMs, maxRetries);
    }

    /** Le copilote peut-il reellement appeler le fournisseur ? */
    public boolean isOperational() {
        return enabled && apiKey != null && !apiKey.isBlank();
    }
}