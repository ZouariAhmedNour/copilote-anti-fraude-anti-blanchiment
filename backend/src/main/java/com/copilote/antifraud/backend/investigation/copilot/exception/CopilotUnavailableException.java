package com.copilote.antifraud.backend.investigation.copilot.exception;

/**
 * Le copilote ne peut pas repondre : desactive, mal configure, ou le
 * fournisseur est en echec.
 *
 * <h2>Pourquoi une exception distincte des exceptions metier du module</h2>
 * <p>Pour que le front puisse faire la difference entre « ta question est
 * invalide » (400), « ce dossier n'existe pas » (404) et « le service d'IA est
 * indisponible » (503). Le troisieme cas est le seul ou l'analyste doit
 * simplement reessayer plus tard : melanger les trois dans une meme exception
 * l'obligerait a lire le texte du message pour savoir quoi faire.</p>
 *
 * <p>Un copilote indisponible n'empeche jamais de traiter un dossier. C'est le
 * sens de la separation : la detection et le verdict sont deterministes, le
 * copilote est une aide.</p>
 */
public class CopilotUnavailableException extends RuntimeException {

    public CopilotUnavailableException(String message) {
        super(message);
    }

    public CopilotUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
