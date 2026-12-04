package com.copilote.antifraud.backend.auth.service.impl;

import com.copilote.antifraud.backend.auth.service.KeycloakAdminService;
import com.copilote.antifraud.backend.user.dto.CreateUserRequest;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
public class KeycloakAdminServiceImpl implements KeycloakAdminService {

    private final WebClient tokenClient;
    private final WebClient adminClient;

    private final String clientId;
    private final String clientSecret;

    public KeycloakAdminServiceImpl(
            @Value("${keycloak.token-uri}") String tokenUri,
            @Value("${keycloak.server-url}") String serverUrl,
            @Value("${keycloak.realm}") String realm,
            @Value("${keycloak.client-id}") String clientId,
            @Value("${keycloak.client-secret}") String clientSecret
    ) {
        this.tokenClient = WebClient.builder().baseUrl(tokenUri).build();
        this.adminClient = WebClient.builder().baseUrl(serverUrl + "/admin/realms/" + realm).build();
        this.clientId = clientId;
        this.clientSecret = clientSecret;
    }

    @Override
    public UUID createKeycloakUser(CreateUserRequest request) {

        String adminToken = fetchAdminToken();

        // --- 1. Création du user Keycloak ---
        String keycloakUserId = createUserAccount(adminToken, request);
        log.info("Keycloak user account created: {}", keycloakUserId);

        // --- 2. Assignation du rôle, protégée : si ça échoue, on ne laisse jamais
        // un user Keycloak sans rôle traîner. createKeycloakUser() doit être "tout ou rien". ---
        try {
            assignRealmRole(adminToken, keycloakUserId, request.getRole().name());
        } catch (RuntimeException roleAssignmentException) {
            log.warn("Role assignment failed for Keycloak user {}, rolling back account creation",
                    keycloakUserId, roleAssignmentException);
            try {
                deleteUserAccount(adminToken, keycloakUserId);
                log.info("Rollback OK: Keycloak user {} deleted after role assignment failure", keycloakUserId);
            } catch (RuntimeException rollbackException) {
                log.error("CRITICAL — orphaned Keycloak user {} could NOT be rolled back after " +
                                "role assignment failure. Manual cleanup required.",
                        keycloakUserId, rollbackException);
            }
            throw roleAssignmentException;
        }

        return UUID.fromString(keycloakUserId);
    }

    @Override
    public void deleteKeycloakUser(UUID keycloakUserId) {
        String adminToken = fetchAdminToken();
        deleteUserAccount(adminToken, keycloakUserId.toString());
    }

    // ---------- Étapes internes, réutilisées par createKeycloakUser et son rollback ----------

    private String createUserAccount(String adminToken, CreateUserRequest request) {

        Map<String, Object> credentials = Map.of(
                "type", "password",
                "value", request.getPassword(),
                "temporary", false
        );

        Map<String, Object> body = Map.of(
                "username", request.getEmail(),
                "email", request.getEmail(),
                "firstName", request.getFirstName(),
                "lastName", request.getLastName(),
                "enabled", true,
                "emailVerified", true,
                "credentials", List.of(credentials)
        );

        var response = adminClient.post()
                .uri("/users")
                .headers(h -> h.setBearerAuth(adminToken))
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .retrieve()
                .toBodilessEntity()
                .block();

        String location = response.getHeaders().getFirst(HttpHeaders.LOCATION);
        if (location == null) {
            // Keycloak a répondu sans header Location : on ne peut pas connaître l'id créé.
            // Mieux vaut échouer bruyamment ici qu'avec un NullPointerException imprécis plus bas.
            throw new IllegalStateException("Keycloak user creation succeeded but returned no Location header");
        }
        return location.substring(location.lastIndexOf('/') + 1);
    }

    private void deleteUserAccount(String adminToken, String keycloakUserId) {
        adminClient.delete()
                .uri("/users/{userId}", keycloakUserId)
                .headers(h -> h.setBearerAuth(adminToken))
                .retrieve()
                .toBodilessEntity()
                .block();
    }

    private void assignRealmRole(String adminToken, String keycloakUserId, String roleName) {

        Map<String, Object> roleRepresentation = fetchRealmRole(adminToken, roleName);

        adminClient.post()
                .uri("/users/{userId}/role-mappings/realm", keycloakUserId)
                .headers(h -> h.setBearerAuth(adminToken))
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(List.of(roleRepresentation))
                .retrieve()
                .toBodilessEntity()
                .block();
    }

    private Map<String, Object> fetchRealmRole(String adminToken, String roleName) {
        try {
            return adminClient.get()
                    .uri("/roles/{roleName}", roleName)
                    .headers(h -> h.setBearerAuth(adminToken))
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .block();
        } catch (WebClientResponseException.Forbidden e) {
            // Message explicite : la cause la plus fréquente de ce 403 est un service account
            // Keycloak sans le rôle client 'view-realm' sur 'realm-management'.
            throw new IllegalStateException(
                    "Keycloak service account lacks permission to read realm role '" + roleName +
                            "'. Check 'view-realm' role on 'realm-management' client.", e);
        }
    }

    private String fetchAdminToken() {

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);

        Map<String, Object> response = tokenClient.post()
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(BodyInserters.fromFormData(form))
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .block();

        return (String) response.get("access_token");
    }
}