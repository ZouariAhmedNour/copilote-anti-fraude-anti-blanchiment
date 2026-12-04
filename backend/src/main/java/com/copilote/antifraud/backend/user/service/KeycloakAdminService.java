package com.copilote.antifraud.backend.auth.service;

import com.copilote.antifraud.backend.user.dto.CreateUserRequest;

import java.util.UUID;

public interface KeycloakAdminService {

    /**
     * Crée le user côté Keycloak (avec mot de passe et rôle assigné)
     * et retourne son id Keycloak (sub claim / user id de l'Admin API).
     */
    UUID createKeycloakUser(CreateUserRequest request);

    /**
     * Supprime le user côté Keycloak. Appelé en miroir de la suppression
     * en base (UserServiceImpl.deleteUser), pour éviter qu'un compte
     * supprimé en DB garde un JWT valide côté Keycloak.
     */
    void deleteKeycloakUser(UUID keycloakUserId);
}