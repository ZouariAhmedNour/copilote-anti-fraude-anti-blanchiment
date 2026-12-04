package com.copilote.antifraud.backend.notification.controller;

import com.copilote.antifraud.backend.notification.dto.request.CreateNotificationDto;
import com.copilote.antifraud.backend.notification.dto.response.NotificationResponseDto;
import com.copilote.antifraud.backend.notification.dto.response.UnreadCountDto;
import com.copilote.antifraud.backend.notification.service.NotificationService;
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
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.UUID;

@RestController
@RequestMapping({"/api/v1/notifications", "/api/notifications"})
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "Endpoints de gestion et suivi des notifications utilisateurs et alertes en temps réel")
@SecurityRequirement(name = "bearerAuth")
public class NotificationController {

    private final NotificationService notificationService;
    private final UserRepository userRepository;

    private User resolveCurrentUser(Authentication authentication) {
        if (authentication instanceof JwtAuthenticationToken jwtAuth) {
            String subject = jwtAuth.getToken().getSubject();
            if (subject != null) {
                try {
                    UUID keycloakId = UUID.fromString(subject);
                    var userOpt = userRepository.findByKeycloakUserId(keycloakId);
                    if (userOpt.isPresent()) return userOpt.get();
                } catch (IllegalArgumentException ignored) {}
            }
            String email = jwtAuth.getToken().getClaimAsString("email");
            if (email != null) {
                var userOpt = userRepository.findByEmail(email);
                if (userOpt.isPresent()) return userOpt.get();
            }
        }
        return null;
    }

    @PostMapping
    @Operation(
            summary = "Créer une nouvelle notification",
            description = "Enregistre une notification en base de données et la diffuse en temps réel via WebSocket au destinataire."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Notification créée avec succès"),
            @ApiResponse(responseCode = "400", description = "Données de notification invalides")
    })
    public ResponseEntity<NotificationResponseDto> create(@Valid @RequestBody CreateNotificationDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(notificationService.create(dto));
    }

    @GetMapping("/me")
    @Operation(
            summary = "Obtenir les notifications de l'utilisateur connecté",
            description = "Renvoie la liste paginée de toutes les notifications destinées à l'utilisateur actuellement authentifié."
    )
    @ApiResponse(responseCode = "200", description = "Liste paginée des notifications")
    public ResponseEntity<Page<NotificationResponseDto>> getForMe(
            Authentication authentication,
            @ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        User user = resolveCurrentUser(authentication);
        if (user == null) {
            return ResponseEntity.ok(new PageImpl<>(Collections.emptyList(), pageable, 0));
        }
        return ResponseEntity.ok(notificationService.getForUser(user.getId(), pageable));
    }

    @GetMapping("/me/unread")
    @Operation(
            summary = "Obtenir les notifications non lues de l'utilisateur connecté",
            description = "Filtre et renvoie uniquement les notifications non acquittées (isRead = false) de l'utilisateur connecté."
    )
    @ApiResponse(responseCode = "200", description = "Notifications non lues récupérées")
    public ResponseEntity<Page<NotificationResponseDto>> getUnreadForMe(
            Authentication authentication,
            @ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        User user = resolveCurrentUser(authentication);
        if (user == null) {
            return ResponseEntity.ok(new PageImpl<>(Collections.emptyList(), pageable, 0));
        }
        return ResponseEntity.ok(notificationService.getUnreadForUser(user.getId(), pageable));
    }

    @GetMapping("/me/unread/count")
    @Operation(
            summary = "Compter les notifications non lues de l'utilisateur connecté",
            description = "Renvoie le nombre entier de notifications non lues. Utilisé pour afficher le badge numérique de la cloche de notification."
    )
    @ApiResponse(responseCode = "200", description = "Compteur de notifications non lues")
    public ResponseEntity<UnreadCountDto> countUnreadForMe(Authentication authentication) {
        User user = resolveCurrentUser(authentication);
        long count = user != null ? notificationService.countUnread(user.getId()) : 0L;
        return ResponseEntity.ok(UnreadCountDto.builder().unreadCount(count).build());
    }

    @PatchMapping("/me/read-all")
    @Operation(
            summary = "Marquer toutes les notifications de l'utilisateur connecté comme lues",
            description = "Met à jour l'ensemble des notifications de l'utilisateur actuel à l'état lu (isRead = true)."
    )
    @ApiResponse(responseCode = "204", description = "Toutes les notifications ont été marquées comme lues")
    public ResponseEntity<Void> markAllAsReadForMe(Authentication authentication) {
        User user = resolveCurrentUser(authentication);
        if (user != null) {
            notificationService.markAllAsRead(user.getId());
        }
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/user/{userId}")
    @Operation(
            summary = "Obtenir les notifications d'un utilisateur par son ID",
            description = "Permet à un administrateur ou superviseur d'inspecter l'historique de notifications d'un collaborateur spécifique."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Notifications de l'utilisateur"),
            @ApiResponse(responseCode = "404", description = "Utilisateur introuvable")
    })
    public ResponseEntity<Page<NotificationResponseDto>> getForUser(
            @Parameter(description = "Identifiant UUID de l'utilisateur", example = "91c47910-0a4a-4924-9f1f-239eb33c8c97", required = true)
            @PathVariable UUID userId,
            @ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(notificationService.getForUser(userId, pageable));
    }

    @GetMapping("/user/{userId}/unread")
    @Operation(
            summary = "Obtenir les notifications non lues d'un utilisateur",
            description = "Renvoie les notifications en attente de lecture pour un utilisateur donné."
    )
    @ApiResponse(responseCode = "200", description = "Notifications non lues de l'utilisateur")
    public ResponseEntity<Page<NotificationResponseDto>> getUnreadForUser(
            @Parameter(description = "Identifiant UUID de l'utilisateur", example = "91c47910-0a4a-4924-9f1f-239eb33c8c97", required = true)
            @PathVariable UUID userId,
            @ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(notificationService.getUnreadForUser(userId, pageable));
    }

    @GetMapping("/user/{userId}/unread/count")
    @Operation(
            summary = "Compter les notifications non lues d'un utilisateur",
            description = "Renvoie le nombre de notifications non lues pour un collaborateur spécifique."
    )
    @ApiResponse(responseCode = "200", description = "Compteur retourné")
    public ResponseEntity<UnreadCountDto> countUnread(
            @Parameter(description = "Identifiant UUID de l'utilisateur", example = "91c47910-0a4a-4924-9f1f-239eb33c8c97", required = true)
            @PathVariable UUID userId) {
        long count = notificationService.countUnread(userId);
        return ResponseEntity.ok(UnreadCountDto.builder().unreadCount(count).build());
    }

    @PatchMapping("/{id}/read")
    @Operation(
            summary = "Marquer une notification comme lue",
            description = "Acquitte individuellement une notification par son identifiant."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Notification marquée comme lue"),
            @ApiResponse(responseCode = "404", description = "Notification introuvable")
    })
    public ResponseEntity<NotificationResponseDto> markAsRead(
            @Parameter(description = "Identifiant UUID de la notification", example = "aac54704-f82e-4e4a-80f1-ab415fab05c6", required = true)
            @PathVariable UUID id) {
        return ResponseEntity.ok(notificationService.markAsRead(id));
    }

    @PatchMapping("/user/{userId}/read-all")
    @Operation(
            summary = "Marquer toutes les notifications d'un utilisateur comme lues",
            description = "Bascule en bloc toutes les notifications d'un collaborateur à l'état lu."
    )
    @ApiResponse(responseCode = "204", description = "Notifications acquittées")
    public ResponseEntity<Void> markAllAsRead(
            @Parameter(description = "Identifiant UUID de l'utilisateur", example = "91c47910-0a4a-4924-9f1f-239eb33c8c97", required = true)
            @PathVariable UUID userId) {
        notificationService.markAllAsRead(userId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    @Operation(
            summary = "Supprimer une notification",
            description = "Supprime définitivement une notification du système."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Notification supprimée"),
            @ApiResponse(responseCode = "404", description = "Notification introuvable")
    })
    public ResponseEntity<Void> delete(
            @Parameter(description = "Identifiant UUID de la notification", example = "aac54704-f82e-4e4a-80f1-ab415fab05c6", required = true)
            @PathVariable UUID id) {
        notificationService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
