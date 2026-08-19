package com.copilote.antifraud.backend.auth.controller;

import com.copilote.antifraud.backend.auth.dto.LoginRequest;
import com.copilote.antifraud.backend.auth.dto.RefreshTokenRequest;
import com.copilote.antifraud.backend.auth.dto.TokenResponse;
import com.copilote.antifraud.backend.auth.service.AuthService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Auth", description = "Authentication against Keycloak")
public class AuthController {

    private final AuthService authService;


    @PostMapping("/login")
    @Operation(summary = "Authenticate with email and password, returns Keycloak tokens")
    public ResponseEntity<TokenResponse> login(@Valid @RequestBody LoginRequest request) {
        System.out.println("DEBUG - Requête login reçue pour: " + request.getEmail());
        TokenResponse response = authService.login(request);

        return ResponseEntity.ok(response);
    }


    @PostMapping("/refresh")
    @Operation(summary = "Exchange a refresh token for a new access token")
    public ResponseEntity<TokenResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {

        TokenResponse response = authService.refresh(request);

        return ResponseEntity.ok(response);
    }
}