package com.copilote.antifraud.backend.alert.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

import java.util.UUID;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class AlertNotFoundException extends RuntimeException {
    public AlertNotFoundException(UUID id) {
        super("Alerte introuvable avec l'identifiant : " + id);
    }
}
