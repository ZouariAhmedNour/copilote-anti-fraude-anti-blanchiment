package com.copilote.antifraud.backend.auth.controller;

import com.copilote.antifraud.backend.auth.dto.LoginRequest;
import com.copilote.antifraud.backend.auth.dto.RefreshTokenRequest;
import com.copilote.antifraud.backend.auth.dto.TokenResponse;
import com.copilote.antifraud.backend.auth.service.AuthService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Auth", description = "Authentification et gestion des jetons d'accès via Keycloak")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    @Operation(
            summary = "Authentification utilisateur (Keycloak)",
            description = """
                    Authentifie un utilisateur (Admin, Analyste, Superviseur, Client) auprès de Keycloak via le flux Password Grant.
                    
                    Renvoie :
                    - `access_token` : jeton JWT Bearer contenant les rôles et permissions
                    - `refresh_token` : jeton de rafraîchissement longue durée
                    - `expires_in` : durée de validité du jeton en secondes
                    - `token_type` : Bearer
                    
                    Pour tester les endpoints sécurisés dans Swagger, copiez la valeur de `access_token`,
                    cliquez sur le bouton vert **Authorize** en haut de la page, et collez-la.
                    """
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Authentification réussie, jetons émis"),
            @ApiResponse(responseCode = "400", description = "Format d'identifiants invalide"),
            @ApiResponse(responseCode = "401", description = "Identifiants incorrects ou compte inactif/bloqué")
    })
    public ResponseEntity<TokenResponse> login(@Valid @RequestBody LoginRequest request) {
        System.out.println("DEBUG - Requête login reçue pour: " + request.getEmail());
        TokenResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/refresh")
    @Operation(
            summary = "Renouveler le jeton d'accès JWT",
            description = "Échange un `refresh_token` valide contre un nouvel `access_token` sans obliger l'utilisateur à ressaisir ses identifiants."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Nouveau jeton d'accès généré avec succès"),
            @ApiResponse(responseCode = "400", description = "Refresh token manquant ou format incorrect"),
            @ApiResponse(responseCode = "401", description = "Refresh token expiré ou révoqué")
    })
    public ResponseEntity<TokenResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        TokenResponse response = authService.refresh(request);
        return ResponseEntity.ok(response);
    }
}