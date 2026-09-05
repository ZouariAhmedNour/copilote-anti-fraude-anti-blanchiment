package com.copilote.antifraud.backend.common.groq;

/**
 * Echec d'un appel a l'API Groq.
 *
 * <h2>Pourquoi cette exception ne porte PAS d'annotation {@code @ResponseStatus}</h2>
 * <p>Elle est technique et n'a pas a decider d'un code HTTP : c'est la couche
 * copilote qui traduira, en {@code CopilotUnavailableException} puis en 503.
 * Surtout, une annotation {@code @ResponseStatus} serait inoperante dans ce
 * projet : le {@code @ExceptionHandler(Exception.class)} de
 * {@code GlobalExceptionHandler} gagne la course sur le
 * {@code ResponseStatusExceptionResolver} et renverrait un 500.</p>
 *
 * <p>{@code retryable} distingue ce qui merite une reprise (429, 5xx, coupure
 * reseau) de ce qui est definitif (401 sur une cle invalide, 400 sur une charge
 * mal formee). Sans cette distinction, la boucle de reprise transformerait une
 * cle expiree en trois appels identiques et neuf secondes d'attente pour
 * l'analyste, avant la meme erreur.</p>
 */
public class GroqException extends RuntimeException {

    private final int statusCode;
    private final boolean retryable;

    public GroqException(String message, int statusCode, boolean retryable) {
        super(message);
        this.statusCode = statusCode;
        this.retryable = retryable;
    }

    public GroqException(String message, int statusCode, boolean retryable, Throwable cause) {
        super(message, cause);
        this.statusCode = statusCode;
        this.retryable = retryable;
    }

    /** Code HTTP renvoye par Groq, ou 0 si l'appel n'a pas abouti. */
    public int getStatusCode() {
        return statusCode;
    }

    public boolean isRetryable() {
        return retryable;
    }
}