package com.copilote.antifraud.backend.user.exception;

import java.util.UUID;

public class KeycloakUserAlreadyLinkedException extends RuntimeException {
    public KeycloakUserAlreadyLinkedException(UUID keycloakUserId) {
        super("A user is already linked to Keycloak account: " + keycloakUserId);
    }
}