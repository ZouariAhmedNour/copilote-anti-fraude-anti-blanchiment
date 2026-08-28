package com.copilote.antifraud.backend.client.security;

import com.copilote.antifraud.backend.client.exception.DuplicateResourceException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.URI;
import java.util.List;
import java.util.Map;

/**
 * Talks to Keycloak's Admin REST API: creates/deletes users and assigns realm roles.
 */
@Slf4j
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

        try {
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
        } catch (HttpClientErrorException.Conflict e) {
            log.warn("Keycloak user already exists for email: {}", email);
            throw new DuplicateResourceException("A user with email '" + email + "' already exists in Keycloak");
        } catch (RestClientResponseException e) {
            log.error("Keycloak API error during createUser (HTTP {}): {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new IllegalStateException("Keycloak error (" + e.getStatusCode() + "): " + e.getResponseBodyAsString(), e);
        }
    }

    /** Assigns a realm role (e.g. CLIENT, ANALYST, ADMIN) to a Keycloak user. */
    public void assignRealmRole(String keycloakUserId, String roleName) {
        String adminToken = fetchAdminAccessToken();

        try {
            // 1. Fetch the full role representation
            Map<?, ?> role = restClient.get()
                    .uri("/admin/realms/{realm}/roles/{roleName}", realm, roleName)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                    .retrieve()
                    .body(Map.class);

            if (role == null) {
                log.warn("Realm role '{}' not found in Keycloak. Skipping role mapping.", roleName);
                return;
            }

            // 2. Assign it to the user
            restClient.post()
                    .uri("/admin/realms/{realm}/users/{id}/role-mappings/realm", realm, keycloakUserId)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(List.of(role))
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException.NotFound e) {
            log.warn("Realm role '{}' not found in Keycloak. Skipping role assignment.", roleName);
        } catch (RestClientResponseException e) {
            log.error("Keycloak error during assignRealmRole '{}' for user {} (HTTP {}): {}",
                    roleName, keycloakUserId, e.getStatusCode(), e.getResponseBodyAsString());
            throw new IllegalStateException("Keycloak role assignment error: " + e.getResponseBodyAsString(), e);
        }
    }

    /** Deletes a Keycloak user (rollback, or when the Client is deleted). */
    public void deleteUser(String keycloakUserId) {
        try {
            String adminToken = fetchAdminAccessToken();
            restClient.delete()
                    .uri("/admin/realms/{realm}/users/{id}", realm, keycloakUserId)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            log.error("Failed to delete Keycloak user {}: {}", keycloakUserId, e.getMessage());
        }
    }

    private String fetchAdminAccessToken() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);

        try {
            RestClient tokenClient = RestClient.create();
            Map<?, ?> tokenResponse = tokenClient.post()
                    .uri(tokenUri)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(Map.class);

            if (tokenResponse == null || tokenResponse.get("access_token") == null) {
                throw new IllegalStateException("Failed to obtain access token from Keycloak: response was empty");
            }
            return (String) tokenResponse.get("access_token");
        } catch (RestClientResponseException e) {
            log.error("Failed to authenticate to Keycloak token endpoint {} (HTTP {}): {}",
                    tokenUri, e.getStatusCode(), e.getResponseBodyAsString());
            throw new IllegalStateException("Keycloak authentication error (" + e.getStatusCode() + "): " + e.getResponseBodyAsString(), e);
        }
    }
}