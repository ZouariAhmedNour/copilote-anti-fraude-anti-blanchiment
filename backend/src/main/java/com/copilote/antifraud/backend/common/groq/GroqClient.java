package com.copilote.antifraud.backend.common.groq;

import com.copilote.antifraud.backend.common.groq.dto.GroqChatRequest;
import com.copilote.antifraud.backend.common.groq.dto.GroqChatResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.time.Duration;

@Component
@Slf4j
public class GroqClient {

    private static final String CHAT_COMPLETIONS = "/chat/completions";

    private final WebClient webClient;
    private final GroqProperties properties;

    public GroqClient(@Qualifier("groqWebClient") WebClient webClient, GroqProperties properties) {
        this.webClient = webClient;
        this.properties = properties;
    }

    /** Le copilote peut-il appeler le fournisseur ? */
    public boolean isOperational() {
        return properties.isOperational();
    }

    public String model() {
        return properties.getModel();
    }

    /**
     * Temperature configuree pour les appels de chat.
     *
     * <p>Exposee ici plutot que de faire dependre chaque module appelant
     * (investigation, futur module de redaction de declaration...) de
     * {@code GroqProperties} directement : ce client reste le seul point de
     * couplage avec la configuration du transport.</p>
     */
    public double chatTemperature() {
        return properties.getTemperature();
    }

    /** Plafond de tokens configure pour les appels de chat. Voir {@link #chatTemperature()}. */
    public int chatMaxTokens() {
        return properties.getMaxTokens();
    }

    public GroqChatResponse chat(GroqChatRequest request) {

        if (!properties.isOperational()) {
            throw new GroqException(
                    "Le copilote est desactive : aucune cle d'API Groq n'est configuree",
                    0, false);
        }

        int maxAttempts = properties.getMaxRetries() + 1;
        GroqException last = null;
        /*
         * Compteur separe du plafond.
         *
         * La trace d'abandon affichait `maxAttempts`, donc « abandonne apres 3
         * tentative(s) » meme sur une erreur definitive rompue au premier appel.
         * C'est trompeur exactement au moment ou l'on cherche a comprendre :
         * l'exploitant conclut a un fournisseur instable qui a refuse trois fois,
         * alors qu'il y a eu UN appel et un refus categorique. Sur un 404 de
         * modele, cela detourne vers un probleme de reseau une erreur de
         * configuration.
         */
        int used = 0;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            used = attempt;
            long startedAt = System.currentTimeMillis();
            try {
                GroqChatResponse response = execute(request);
                logSuccess(response, System.currentTimeMillis() - startedAt, attempt);
                return response;

            } catch (GroqException ex) {
                last = ex;

                if (!ex.isRetryable() || attempt == maxAttempts) {
                    break;
                }

                long wait = properties.getRetryBackoffMs() * (1L << (attempt - 1));
                log.warn("Appel Groq en echec (HTTP {}), tentative {}/{}, reprise dans {} ms : {}",
                        ex.getStatusCode(), attempt, maxAttempts, wait, ex.getMessage());
                sleep(wait);
            }
        }

        // On DIT quand l'erreur est definitive : sans cette mention, un lecteur du
        // journal ne peut pas distinguer « rejoue et toujours en echec » de
        // « refus immediat, rejouer n'aurait servi a rien ».
        boolean definitive = last != null && !last.isRetryable();
        log.error("Appel Groq abandonne apres {} tentative(s){} : {}",
                used,
                definitive ? " (erreur definitive, aucune reprise tentee)" : "",
                last == null ? "cause inconnue" : last.getMessage());

        throw last != null ? last
                : new GroqException("Appel Groq en echec, cause inconnue", 0, false);
    }

    // ==================================================================
    // Appel HTTP
    // ==================================================================

    private GroqChatResponse execute(GroqChatRequest request) {
        try {
            /*
             * Chaine volontairement minimale : post -> uri -> bodyValue ->
             * retrieve -> bodyToMono -> block.
             *
             * Il y avait ici un `.onStatus(HttpStatusCode::isError, ...)` cense
             * lire le corps d'erreur brut avant la deserialisation. Il est
             * supprime pour deux raisons.
             *
             * 1. Il ne compilait pas. `onStatus` n'est pas disponible sur le
             *    maillon rendu par `retrieve()` dans la version de Spring de ce
             *    projet, et les deux autres erreurs (`bodyToMono(Class<String>)`,
             *    `statusCode()`) n'etaient que la cascade de celle-la : le type
             *    du parametre `clientResponse` etant inconnu, aucun appel sur
             *    lui ne pouvait etre resolu.
             *
             * 2. Il etait REDONDANT. Le commentaire qui le justifiait affirmait
             *    qu'une `WebClientResponseException` « ne dit que le code HTTP ».
             *    C'est faux : elle porte `getStatusCode()` ET
             *    `getResponseBodyAsString()`, c'est-a-dire exactement les deux
             *    valeurs que `onStatus` allait chercher. Le bloc `catch` plus
             *    bas fait donc deja le travail, avec le meme `toException`.
             *
             * Cette chaine est celle deja utilisee par AuthServiceImpl et
             * KeycloakAdminServiceImpl dans ce projet : c'est une API stable ici,
             * pas un pari.
             */
            GroqChatResponse response = webClient.post()
                    .uri(CHAT_COMPLETIONS)
                    .bodyValue(request)
                    .retrieve()
                    .bodyToMono(GroqChatResponse.class)
                    /*
                     * Troisieme borne, et la seule qui garantisse la restitution du
                     * thread servlet. Legerement superieure au timeout reseau pour
                     * que l'erreur remontee soit la plus precise des deux.
                     */
                    .block(Duration.ofMillis(properties.getTimeoutMs() + 2_000));

            if (response == null) {
                throw new GroqException("Groq a renvoye un corps vide", 0, true);
            }
            if (response.firstChoice() == null) {
                throw new GroqException("Groq a renvoye une reponse sans aucun choix", 200, true);
            }
            return response;

        } catch (GroqException ex) {
            throw ex;

        } catch (WebClientRequestException ex) {
            throw new GroqException(
                    "Groq injoignable : " + rootMessage(ex), 0, true, ex);

        } catch (WebClientResponseException ex) {
            throw toException(ex.getStatusCode().value(), ex.getResponseBodyAsString());

        } catch (RuntimeException ex) {
            throw new GroqException("Appel Groq en echec : " + rootMessage(ex), 0, true, ex);
        }
    }

    private GroqException toException(int status, String body) {
        String detail = extractMessage(body);

        return switch (status) {
            case 429 -> new GroqException(
                    "Quota Groq atteint (429). " + detail, status, true);

            case 401 -> new GroqException(
                    "Cle d'API Groq refusee (401). Verifie la variable "
                            + "d'environnement GROQ_API_KEY. " + detail, status, false);

            case 403 -> new GroqException(
                    "Acces Groq interdit (403) : ce compte n'a pas acces a ce modele. "
                            + detail, status, false);

            /*
             * 404 est traite SEPAREMENT de 400/422, et ce n'est pas un detail.
             *
             * L'URL de cet appel est une constante (`/chat/completions`) sur une
             * base fixee par configuration : elle ne peut pas etre « introuvable »
             * par accident. Un 404 ici ne designe donc jamais le chemin, il designe
             * le MODELE demande dans la charge — retire du catalogue, mal
             * orthographie, ou inaccessible a ce compte.
             *
             * Les regrouper avec 400/422 forcait a lire « ou schema d'outil
             * invalide » sur une erreur qui n'a rien a voir avec les outils, donc a
             * suspecter le code des cinq outils alors qu'une ligne de configuration
             * suffit. C'est du temps perdu sur une fausse piste.
             */
            case 404 -> new GroqException(
                    "Modele Groq introuvable (404) : « " + properties.getModel()
                            + " » n'existe pas ou a ete retire du catalogue. Le chemin de "
                            + "l'API est fixe, seul le modele peut etre en cause. Liste les "
                            + "modeles disponibles pour ta cle avec : curl -H \"Authorization: "
                            + "Bearer $GROQ_API_KEY\" " + properties.getBaseUrl()
                            + "/models  puis corrige copilot.groq.model. "
                            + "Attention : le modele choisi doit supporter le tool calling. "
                            + detail, status, false);

            case 400, 422 -> new GroqException(
                    "Requete Groq refusee (" + status + "). Cause probable : schema d'outil "
                            + "invalide, ou historique de conversation mal forme (un message "
                            + "'tool' doit suivre immediatement l'assistant qui l'a demande). "
                            + detail, status, false);

            case 413 -> new GroqException(
                    "Charge trop volumineuse (413) : la conversation depasse la fenetre "
                            + "de contexte du modele. Reduis l'historique envoye. " + detail,
                    status, false);

            default -> {
                boolean serverSide = status >= 500;
                yield new GroqException(
                        "Groq a repondu " + status + ". " + detail, status, serverSide);
            }
        };
    }

    /**
     * Extrait de quoi diagnostiquer, depuis le corps d'erreur brut de Groq.
     *
     * <h3>Cette methode renvoyait « , »</h3>
     * <p>La version precedente avancait DEUX fois vers le guillemet suivant apres
     * la cle {@code "message"} : elle se placait donc sur le guillemet FERMANT de
     * la valeur, puis lisait jusqu'au guillemet ouvrant de la cle suivante. Sur un
     * corps Groq classique
     * {@code {"error":{"message":"The model ... does not exist","type":...}}},
     * elle renvoyait le seul caractere separant les deux : la virgule.</p>
     *
     * <p>Le symptome etait un message d'erreur qui se terminait par « , » — le
     * diagnostic reel du fournisseur, c'est-a-dire la seule information utile de
     * tout l'echange, etait jete a la poubelle. C'est le pire defaut possible pour
     * du code de gestion d'erreur : il ne se manifeste que le jour ou l'on a
     * besoin de lui.</p>
     *
     * <p>On lit aussi {@code "code"} ({@code model_not_found},
     * {@code tool_use_failed}, ...) : c'est le champ qui NOMME le probleme, la ou
     * {@code message} le raconte.</p>
     *
     * <p>Lecture a la main et non via Jackson, deliberement : ce corps arrive
     * justement quand quelque chose ne va pas, il peut etre tronque ou ne pas etre
     * du JSON du tout (page HTML d'un proxy, corps vide). Un parseur strict
     * echouerait alors en masquant une deuxieme fois la cause reelle. Ici, le pire
     * cas rend le corps brut tronque, ce qui reste exploitable.</p>
     */
    private String extractMessage(String body) {
        if (body == null || body.isBlank()) {
            return "";
        }

        String message = readJsonString(body, "message");
        String code = readJsonString(body, "code");

        if (message == null && code == null) {
            return truncate(body);
        }
        if (code == null) {
            return message;
        }
        if (message == null) {
            return "code=" + code;
        }
        return message + " (code=" + code + ")";
    }

    /**
     * Valeur textuelle d'une cle JSON, echappements compris.
     *
     * <p>Gere {@code \"} : sans cela, un message contenant un guillemet echappe
     * serait coupe en son milieu — et les messages d'erreur de Groq citent
     * volontiers le nom du modele entre quotes.</p>
     *
     * @return la valeur, ou {@code null} si la cle est absente ou non textuelle
     */
    private String readJsonString(String body, String key) {
        String needle = "\"" + key + "\"";
        int at = body.indexOf(needle);
        if (at < 0) {
            return null;
        }

        // Premier guillemet APRES la cle : c'est celui qui ouvre la valeur.
        int open = body.indexOf('"', at + needle.length());
        if (open < 0) {
            return null;
        }

        StringBuilder out = new StringBuilder();
        for (int i = open + 1; i < body.length(); i++) {
            char current = body.charAt(i);

            if (current == '\\' && i + 1 < body.length()) {
                char escaped = body.charAt(i + 1);
                switch (escaped) {
                    case '"' -> out.append('"');
                    case '\\' -> out.append('\\');
                    // Les sauts de ligne deviennent des espaces : ce texte part
                    // dans une ligne de log et dans un message HTTP.
                    case 'n', 'r', 't' -> out.append(' ');
                    default -> out.append(escaped);
                }
                i++;
                continue;
            }

            if (current == '"') {
                String value = out.toString().trim();
                return value.isEmpty() ? null : value;
            }
            out.append(current);
        }

        // Guillemet fermant absent : corps tronque. On ne renvoie rien plutot
        // qu'une valeur coupee arbitrairement.
        return null;
    }

    private String truncate(String body) {
        return body.length() > 300 ? body.substring(0, 297) + "..." : body;
    }

    private String rootMessage(Throwable throwable) {
        Throwable current = throwable;
        while (current.getCause() != null && current.getCause() != current) {
            current = current.getCause();
        }
        String message = current.getMessage();
        return message == null || message.isBlank() ? current.getClass().getSimpleName() : message;
    }

    private void logSuccess(GroqChatResponse response, long latencyMs, int attempt) {
        GroqChatResponse.Usage usage = response.usage();

        log.info("Groq {} : {} ms, {} prompt / {} completion tokens, finish={}, outils={}{}",
                response.model() != null ? response.model() : properties.getModel(),
                latencyMs,
                usage == null ? "?" : usage.promptTokens(),
                usage == null ? "?" : usage.completionTokens(),
                response.finishReason(),
                response.toolCalls().stream().map(call -> String.valueOf(call.toolName())).toList(),
                attempt > 1 ? " (tentative " + attempt + ")" : "");

        if (response.truncated()) {
            log.warn("Reponse Groq TRONQUEE par le plafond de {} tokens : la reponse rendue "
                            + "a l'analyste est incomplete et doit etre signalee comme telle.",
                    properties.getMaxTokens());
        }
    }

    private void sleep(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new GroqException("Appel Groq interrompu pendant l'attente de reprise",
                    0, false, ex);
        }
    }
}