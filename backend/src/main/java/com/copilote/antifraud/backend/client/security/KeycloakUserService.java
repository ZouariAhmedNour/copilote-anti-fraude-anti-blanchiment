package com.copilote.antifraud.backend.client.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.util.List;
import java.util.Map;

/**
 * Talks to Keycloak's Admin REST API: creates/deletes users and assigns realm roles.
 */
@Service
public class KeycloakUserService {

    private final RestClient restClient;
    private final String realm;
    private final String clientId;
    private final String clientSecret;
    private final String tokenUri;

    public KeycloakUserService(
            @Value("${keycloak.server-url}") String serverUrl,
            @Value("${keycloak.realm}") String realm,
            @Value("${keycloak.client-id}") String clientId,
            @Value("${keycloak.client-secret}") String clientSecret,
            @Value("${keycloak.token-uri}") String tokenUri) {
        this.restClient = RestClient.create(serverUrl);
        this.realm = realm;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.tokenUri = tokenUri;
    }

    /** Creates a Keycloak user and returns its Keycloak user id (UUID). */
    public String createUser(String email, String firstName, String lastName, String password) {
        String adminToken = fetchAdminAccessToken();

        Map<String, Object> credential = Map.of(
                "type", "password",
                "value", password,
                "temporary", false
        );

        Map<String, Object> userPayload = Map.of(
                "username", email,
                "email", email,
                "firstName", firstName,
                "lastName", lastName,
                "enabled", true,
                "emailVerified", true,
                "credentials", List.of(credential)
        );

        var response = restClient.post()
                .uri("/admin/realms/{realm}/users", realm)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(userPayload)
                .retrieve()
                .toBodilessEntity();

        URI location = response.getHeaders().getLocation();
        if (location == null) {
            throw new IllegalStateException("Keycloak did not return a Location header for the created user");
        }
        String path = location.getPath();
        return path.substring(path.lastIndexOf('/') + 1);
    }

    /** Assigns a realm role (e.g. CLIENT, ANALYST, ADMIN) to a Keycloak user. */
    public void assignRealmRole(String keycloakUserId, String roleName) {
        String adminToken = fetchAdminAccessToken();

        // 1. Fetch the full role representation (Keycloak needs its internal id, not just the name)
        Map<?, ?> role = restClient.get()
                .uri("/admin/realms/{realm}/roles/{roleName}", realm, roleName)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .retrieve()
                .body(Map.class);

        if (role == null) {
            throw new IllegalStateException("Realm role not found in Keycloak: " + roleName);
        }

        // 2. Assign it to the user
        restClient.post()
                .uri("/admin/realms/{realm}/users/{id}/role-mappings/realm", realm, keycloakUserId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(List.of(role))
                .retrieve()
                .toBodilessEntity();
    }

    /** Deletes a Keycloak user (rollback, or when the Client is deleted). */
    public void deleteUser(String keycloakUserId) {
        String adminToken = fetchAdminAccessToken();
        restClient.delete()
                .uri("/admin/realms/{realm}/users/{id}", realm, keycloakUserId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .retrieve()
                .toBodilessEntity();
    }

    private String fetchAdminAccessToken() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);

        RestClient tokenClient = RestClient.create();
        Map<?, ?> tokenResponse = tokenClient.post()
                .uri(tokenUri)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(Map.class);

        return (String) tokenResponse.get("access_token");
    }
}