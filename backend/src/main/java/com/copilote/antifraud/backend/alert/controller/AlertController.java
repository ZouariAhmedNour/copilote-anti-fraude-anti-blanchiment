package com.copilote.antifraud.backend.alert.controller;

import com.copilote.antifraud.backend.alert.dto.request.AssignAlertRequestDto;
import com.copilote.antifraud.backend.alert.dto.request.CreateAlertRequestDto;
import com.copilote.antifraud.backend.alert.dto.request.UpdateAlertStatusDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertDetailResponseDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertResponseDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertStatsDto;
import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import com.copilote.antifraud.backend.alert.enums.AlertStatus;
import com.copilote.antifraud.backend.alert.service.AlertService;
import com.copilote.antifraud.backend.auth.security.SecurityRoles;
import com.copilote.antifraud.backend.user.entity.User;
import com.copilote.antifraud.backend.user.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/alerts")
@RequiredArgsConstructor
@Tag(name = "Alerts", description = "Endpoints de gestion et d'investigation des alertes AML / Fraude")
@PreAuthorize(SecurityRoles.STAFF)
public class AlertController {

    private final AlertService alertService;
    private final UserRepository userRepository;

    private UUID resolveCurrentUserId(Authentication authentication) {
        if (authentication instanceof JwtAuthenticationToken jwtAuth) {
            String subject = jwtAuth.getToken().getSubject();
            if (subject != null) {
                try {
                    UUID keycloakId = UUID.fromString(subject);
                    return userRepository.findByKeycloakUserId(keycloakId).map(User::getId).orElse(null);
                } catch (IllegalArgumentException ignored) {}
            }
            String email = jwtAuth.getToken().getClaimAsString("email");
            if (email != null) {
                return userRepository.findByEmail(email).map(User::getId).orElse(null);
            }
        }
        return null;
    }

    @GetMapping
    @Operation(summary = "Rechercher et filtrer les alertes")
    public ResponseEntity<Page<AlertResponseDto>> search(
            @RequestParam(required = false) AlertStatus status,
            @RequestParam(required = false) AlertSeverity severity,
            @RequestParam(required = false) Long clientId,
            @RequestParam(required = false) UUID assignedToId,
            @RequestParam(required = false) String query,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {

        return ResponseEntity.ok(alertService.search(status, severity, clientId, assignedToId, query, pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtenir les détails complets d'une alerte")
    public ResponseEntity<AlertDetailResponseDto> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(alertService.getById(id));
    }

    @PostMapping
    @Operation(summary = "Créer manuellement une alerte")
    public ResponseEntity<AlertResponseDto> create(@Valid @RequestBody CreateAlertRequestDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(alertService.create(dto));
    }

    @RequestMapping(value = "/{id}/assign", method = {RequestMethod.POST, RequestMethod.PATCH})
    @Operation(summary = "Assigner une alerte à un analyste")
    public ResponseEntity<AlertDetailResponseDto> assign(
            @PathVariable UUID id,
            @Valid @RequestBody AssignAlertRequestDto dto,
            Authentication authentication) {
        UUID currentUserId = resolveCurrentUserId(authentication);
        return ResponseEntity.ok(alertService.assign(id, dto, currentUserId));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Mettre à jour le statut d'une alerte")
    public ResponseEntity<AlertDetailResponseDto> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateAlertStatusDto dto,
            Authentication authentication) {
        UUID currentUserId = resolveCurrentUserId(authentication);
        return ResponseEntity.ok(alertService.updateStatus(id, dto, currentUserId));
    }

    @GetMapping("/stats")
    @Operation(summary = "Obtenir les compteurs et statistiques d'alertes")
    public ResponseEntity<AlertStatsDto> getStats() {
        return ResponseEntity.ok(alertService.getStats());
    }
}
