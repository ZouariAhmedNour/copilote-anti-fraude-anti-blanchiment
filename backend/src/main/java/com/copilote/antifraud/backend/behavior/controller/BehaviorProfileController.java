package com.copilote.antifraud.backend.behavior.controller;

import com.copilote.antifraud.backend.behavior.dto.request.ProfileRebuildRequestDto;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorAnalysisResponseDto;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorProfileResponseDto;
import com.copilote.antifraud.backend.behavior.service.BehaviorAnalysisService;
import com.copilote.antifraud.backend.behavior.service.BehaviorProfileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

/**
 * REST API of the behavioral profile module.
 *
 * <p>Analysts/admins consult and rebuild profiles and run per-transaction
 * analysis; a client can read only its own profile via {@code /profiles/me}.</p>
 */
@RestController
@RequestMapping("/api/v1/behavior")
@RequiredArgsConstructor
@Tag(name = "Behavior", description = "Profil comportemental et detection d'ecarts transactionnels")
@SecurityRequirement(name = "bearerAuth")
public class BehaviorProfileController {

    private final BehaviorProfileService behaviorProfileService;
    private final BehaviorAnalysisService behaviorAnalysisService;

    @GetMapping("/profiles/{clientId}")
   // @PreAuthorize("hasAnyRole('ANALYST','ADMIN')")
    @Operation(summary = "Consulter le profil comportemental d'un client")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profil trouve"),
            @ApiResponse(responseCode = "404", description = "Aucun profil disponible pour ce client")
    })
    public ResponseEntity<BehaviorProfileResponseDto> getProfile(@PathVariable Long clientId) {
        return ResponseEntity.ok(behaviorProfileService.getProfile(clientId));
    }

    @GetMapping("/profiles/me")
    @PreAuthorize("hasAnyRole('CLIENT','ANALYST','ADMIN')")
    @Operation(summary = "Consulter son propre profil comportemental (client authentifie)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profil trouve"),
            @ApiResponse(responseCode = "404", description = "Aucun profil disponible")
    })
    public ResponseEntity<BehaviorProfileResponseDto> getMyProfile(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(behaviorProfileService.getProfileForKeycloakUser(jwt.getSubject()));
    }

    @PostMapping("/profiles/{clientId}/rebuild")
    //@PreAuthorize("hasAnyRole('ANALYST','ADMIN')")
    @Operation(summary = "Recalculer le profil comportemental d'un client (fenetre glissante)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profil recalcule"),
            @ApiResponse(responseCode = "404", description = "Client introuvable")
    })
    public ResponseEntity<BehaviorProfileResponseDto> rebuildProfile(
            @PathVariable Long clientId,
            @Valid @RequestBody(required = false) ProfileRebuildRequestDto request) {
        Integer windowDays = request != null ? request.getWindowDays() : null;
        return ResponseEntity.ok(behaviorProfileService.rebuildProfile(clientId, windowDays));
    }

    @PostMapping("/profiles/rebuild-all")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Recalculer le profil de tous les clients ayant des transactions",
            description = "Traitement par lot, idempotent. Retourne le nombre de profils reconstruits.")
    @ApiResponse(responseCode = "200", description = "Recalcul global termine")
    public ResponseEntity<Integer> rebuildAll(
            @Valid @RequestBody(required = false) ProfileRebuildRequestDto request) {
        Integer windowDays = request != null ? request.getWindowDays() : null;
        return ResponseEntity.ok(behaviorProfileService.rebuildAllProfiles(windowDays));
    }

    @PostMapping("/analysis/transactions/{transactionId}")
    //@PreAuthorize("hasAnyRole('ANALYST','ADMIN')")
    @Operation(summary = "Analyser une transaction contre le profil de son client",
            description = "Retourne les signaux d'ecart typés (sans score de risque ni alerte).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Analyse effectuee"),
            @ApiResponse(responseCode = "404", description = "Transaction introuvable")
    })
    public ResponseEntity<BehaviorAnalysisResponseDto> analyzeTransaction(@PathVariable Long transactionId) {
        return ResponseEntity.status(HttpStatus.OK)
                .body(behaviorAnalysisService.analyzeTransaction(transactionId));
    }
}
