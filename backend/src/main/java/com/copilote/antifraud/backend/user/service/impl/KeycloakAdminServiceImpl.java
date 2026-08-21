package com.copilote.antifraud.backend.auth.service.impl;

import com.copilote.antifraud.backend.auth.service.KeycloakAdminService;
import com.copilote.antifraud.backend.user.dto.CreateUserRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.List;
import java.util.Map;
import java.util.UUID;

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
        String keycloakUserId = location.substring(location.lastIndexOf('/') + 1);

        assignRealmRole(adminToken, keycloakUserId, request.getRole().name());

        return UUID.fromString(keycloakUserId);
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


    @SuppressWarnings("unchecked")
    private Map<String, Object> fetchRealmRole(String adminToken, String roleName) {

        return adminClient.get()
                .uri("/roles/{roleName}", roleName)
                .headers(h -> h.setBearerAuth(adminToken))
                .retrieve()
                .bodyToMono(Map.class)
                .block();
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
                .bodyToMono(Map.class)
                .block();

        return (String) response.get("access_token");
    }
}