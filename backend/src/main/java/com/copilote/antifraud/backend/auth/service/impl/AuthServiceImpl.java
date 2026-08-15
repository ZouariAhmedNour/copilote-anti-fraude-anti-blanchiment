package com.copilote.antifraud.backend.auth.service.impl;

import com.copilote.antifraud.backend.auth.dto.LoginRequest;
import com.copilote.antifraud.backend.auth.dto.RefreshTokenRequest;
import com.copilote.antifraud.backend.auth.dto.TokenResponse;
import com.copilote.antifraud.backend.auth.exception.InvalidCredentialsException;
import com.copilote.antifraud.backend.auth.service.AuthService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

@Service
public class AuthServiceImpl implements AuthService {

    private final WebClient webClient;

    private final String clientId;
    private final String clientSecret;

    public AuthServiceImpl(
            @Value("${keycloak.token-uri}") String tokenUri,
            @Value("${keycloak.client-id}") String clientId,
            @Value("${keycloak.client-secret}") String clientSecret
    ) {
        this.webClient = WebClient.builder().baseUrl(tokenUri).build();
        this.clientId = clientId;
        this.clientSecret = clientSecret;
    }


    @Override
    public TokenResponse login(LoginRequest request) {

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "password");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("username", request.getEmail());
        form.add("password", request.getPassword());

        return exchangeToken(form);
    }


    @Override
    public TokenResponse refresh(RefreshTokenRequest request) {

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "refresh_token");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("refresh_token", request.getRefreshToken());

        return exchangeToken(form);
    }


    private TokenResponse exchangeToken(MultiValueMap<String, String> form) {

        try {
            return webClient.post()
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(BodyInserters.fromFormData(form))
                    .retrieve()
                    .bodyToMono(TokenResponse.class)
                    .block();

        } catch (WebClientResponseException.BadRequest | WebClientResponseException.Unauthorized ex) {
            System.out.println("DEBUG - Keycloak status: " + ex.getStatusCode());
            System.out.println("DEBUG - Keycloak error body: " + ex.getResponseBodyAsString());
            throw new InvalidCredentialsException();

        } catch (Exception ex) {
            System.out.println("DEBUG - Unexpected exception type: " + ex.getClass().getName());
            System.out.println("DEBUG - Message: " + ex.getMessage());
            throw ex;
        }
    }
}