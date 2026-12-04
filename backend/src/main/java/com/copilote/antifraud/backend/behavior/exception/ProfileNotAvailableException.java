package com.copilote.antifraud.backend.behavior.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Thrown when a behavioral profile is requested for a client, but none has been
 * built yet. Distinct from INSUFFICIENT_DATA: here the row does not exist at all.
 */
@ResponseStatus(HttpStatus.NOT_FOUND)
public class ProfileNotAvailableException extends RuntimeException {

    public ProfileNotAvailableException(Long clientId) {
        super("Aucun profil comportemental disponible pour le client " + clientId
                + ". Lancez d'abord un recalcul (rebuild).");
    }

    public ProfileNotAvailableException(String message) {
        super(message);
    }
}
