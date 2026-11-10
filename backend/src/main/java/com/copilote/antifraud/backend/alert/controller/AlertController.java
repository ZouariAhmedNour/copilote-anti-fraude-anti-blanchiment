package com.copilote.antifraud.backend.alert.controller;

import com.copilote.antifraud.backend.alert.dto.request.AssignAlertRequestDto;
import com.copilote.antifraud.backend.alert.dto.request.CreateAlertRequestDto;
import com.copilote.antifraud.backend.alert.dto.request.UpdateAlertStatusDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertDetailResponseDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertResponseDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertStatsDto;
import com.copilote.antifraud.backend.alert.dto.response.AssignableUserDto;
import com.copilote.antifraud.backend.enums.Role;
import com.copilote.antifraud.backend.enums.UserStatus;
import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import com.copilote.antifraud.backend.alert.enums.AlertStatus;
import com.copilote.antifraud.backend.alert.service.AlertService;
import com.copilote.antifraud.backend.auth.security.SecurityRoles;
import com.copilote.antifraud.backend.user.entity.User;
import com.copilote.antifraud.backend.user.repository.UserRepository;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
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

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/alerts")
@RequiredArgsConstructor
@Tag(name = "Alerts", description = "Endpoints de gestion et d'investigation des alertes AML / Fraude")
@SecurityRequirement(name = "bearerAuth")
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
    @Operation(
            summary = "Rechercher et filtrer les alertes",
            description = """
                    Recherche paginée d'alertes AML et Fraude avec filtres multicritères :
                    - status : statut du cycle de vie (NEW, IN_REVIEW, ESCALATED, RESOLVED, CLOSED_FALSE_POSITIVE, etc.)
                    - severity : niveau de criticité (LOW, MEDIUM, HIGH, CRITICAL)
                    - clientId : filtrer sur un client précis
                    - assignedToId : filtrer sur l'analyste affecté
                    - query : recherche textuelle libre dans la référence, le titre ou la description
                    """
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Page d'alertes récupérée avec succès"),
            @ApiResponse(responseCode = "403", description = "Accès refusé : rôle STAFF requis")
    })
    public ResponseEntity<Page<AlertResponseDto>> search(
            @Parameter(description = "Filtrer par statut de l'alerte") @RequestParam(required = false) AlertStatus status,
            @Parameter(description = "Filtrer par sévérité") @RequestParam(required = false) AlertSeverity severity,
            @Parameter(description = "Filtrer par identifiant client") @RequestParam(required = false) Long clientId,
            @Parameter(description = "Filtrer par identifiant analyste assigné") @RequestParam(required = false) UUID assignedToId,
            @Parameter(description = "Recherche textuelle libre") @RequestParam(required = false) String query,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {

        return ResponseEntity.ok(alertService.search(status, severity, clientId, assignedToId, query, pageable));
    }

    @GetMapping("/{id}")
    @Operation(
            summary = "Obtenir les détails complets d'une alerte",
            description = """
                    Retourne l'ensemble des informations d'une alerte :
                    - Données d'alerte (référence, statut, sévérité, score calculé).
                    - Informations sur le client concerné.
                    - Détails de la transaction bancaire liée (montant, motif, compte source, bénéficiaire).
                    - Historique des actions et commentaires d'investigation.
                    """
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Alerte trouvée"),
            @ApiResponse(responseCode = "404", description = "Alerte introuvable")
    })
    public ResponseEntity<AlertDetailResponseDto> getById(
            @Parameter(description = "Identifiant UUID de l'alerte", example = "a5b20420-c6e5-403f-af28-cbfefbf58dfc", required = true)
            @PathVariable UUID id) {
        return ResponseEntity.ok(alertService.getById(id));
    }

    @PostMapping
    @Operation(
            summary = "Créer manuellement une alerte",
            description = "Permet à un analyste ou superviseur de consigner manuellement une alerte de fraude ou suspicion de blanchiment."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Alerte créée avec succès"),
            @ApiResponse(responseCode = "400", description = "Données d'alerte invalides")
    })
    public ResponseEntity<AlertResponseDto> create(@Valid @RequestBody CreateAlertRequestDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(alertService.create(dto));
    }

    @RequestMapping(value = "/{id}/assign", method = {RequestMethod.POST, RequestMethod.PATCH})
    @Operation(
            summary = "Assigner une alerte à un analyste",
            description = "Affecte le traitement de l'alerte à un membre de l'équipe (analyste ou responsable de conformité) et journalise l'action."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Alerte assignée avec succès"),
            @ApiResponse(responseCode = "400", description = "Données d'assignation invalides"),
            @ApiResponse(responseCode = "404", description = "Alerte ou utilisateur assigné introuvable")
    })
    public ResponseEntity<AlertDetailResponseDto> assign(
            @Parameter(description = "Identifiant UUID de l'alerte", example = "a5b20420-c6e5-403f-af28-cbfefbf58dfc", required = true)
            @PathVariable UUID id,
            @Valid @RequestBody AssignAlertRequestDto dto,
            Authentication authentication) {
        UUID currentUserId = resolveCurrentUserId(authentication);
        return ResponseEntity.ok(alertService.assign(id, dto, currentUserId));
    }

    @PatchMapping("/{id}/status")
    @Operation(
            summary = "Mettre à jour le statut d'une alerte",
            description = """
                    Fait évoluer le statut du cycle de vie de l'alerte :
                    - NEW -> IN_REVIEW : prise en charge
                    - IN_REVIEW -> ESCALATED : escalade vers la conformité / superviseur
                    - IN_REVIEW / ESCALATED -> CLOSED_FALSE_POSITIVE : faux positif avéré
                    - IN_REVIEW / ESCALATED -> RESOLVED : fraude confirmée et traitée
                    """
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Statut de l'alerte mis à jour"),
            @ApiResponse(responseCode = "400", description = "Transition de statut invalide ou note manquante"),
            @ApiResponse(responseCode = "404", description = "Alerte introuvable")
    })
    public ResponseEntity<AlertDetailResponseDto> updateStatus(
            @Parameter(description = "Identifiant UUID de l'alerte", example = "a5b20420-c6e5-403f-af28-cbfefbf58dfc", required = true)
            @PathVariable UUID id,
            @Valid @RequestBody UpdateAlertStatusDto dto,
            Authentication authentication) {
        UUID currentUserId = resolveCurrentUserId(authentication);
        return ResponseEntity.ok(alertService.updateStatus(id, dto, currentUserId));
    }

    /**
     * Utilisateurs a qui une alerte peut etre assignee : staff de supervision non suspendu.
     * Remplace la liste d'analystes inventes (« u-analyst-1 »...) qui etait codee en dur
     * dans le frontend et provoquait une erreur 400 a chaque assignation.
     * Accessible a tout le staff (contrairement a /api/users, reserve aux admins).
     */
    @GetMapping("/assignable-users")
    @Operation(summary = "Lister les utilisateurs assignables",
            description = "Staff habilite a traiter une alerte (ANALYST, SUPERVISOR, COMPLIANCE_OFFICER, ADMIN, SUPER_ADMIN), hors comptes suspendus.")
    public ResponseEntity<List<AssignableUserDto>> assignableUsers() {
        List<Role> roles = List.of(Role.ANALYST, Role.SUPERVISOR, Role.COMPLIANCE_OFFICER, Role.ADMIN, Role.SUPER_ADMIN);
        List<AssignableUserDto> users = userRepository.findByRoleIn(roles).stream()
                .filter(u -> u.getStatus() != UserStatus.SUSPENDED)
                .sorted(Comparator.comparing((User u) -> roles.indexOf(u.getRole()))
                        .thenComparing(User::getLastName, Comparator.nullsLast(String::compareToIgnoreCase)))
                .map(u -> new AssignableUserDto(u.getId(), u.getFirstName(), u.getLastName(), u.getEmail(), u.getRole()))
                .toList();
        return ResponseEntity.ok(users);
    }

    @GetMapping("/stats")
    @Operation(
            summary = "Obtenir les compteurs et statistiques d'alertes",
            description = "Fournit les métriques globales destinées au tableau de bord : nombre total d'alertes, répartition par sévérité (CRITICAL, HIGH, MEDIUM, LOW) et par statut de traitement."
    )
    @ApiResponse(responseCode = "200", description = "Statistiques calculées avec succès")
    public ResponseEntity<AlertStatsDto> getStats() {
        return ResponseEntity.ok(alertService.getStats());
    }
}
