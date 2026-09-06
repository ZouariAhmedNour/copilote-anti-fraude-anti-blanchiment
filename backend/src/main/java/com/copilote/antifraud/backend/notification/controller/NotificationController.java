package com.copilote.antifraud.backend.notification.controller;

import com.copilote.antifraud.backend.notification.dto.request.CreateNotificationDto;
import com.copilote.antifraud.backend.notification.dto.response.NotificationResponseDto;
import com.copilote.antifraud.backend.notification.dto.response.UnreadCountDto;
import com.copilote.antifraud.backend.notification.service.NotificationService;
import com.copilote.antifraud.backend.user.entity.User;
import com.copilote.antifraud.backend.user.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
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
@Tag(name = "Notifications", description = "Endpoints de gestion des notifications utilisateurs")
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
    @Operation(summary = "Créer une nouvelle notification")
    public ResponseEntity<NotificationResponseDto> create(@Valid @RequestBody CreateNotificationDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(notificationService.create(dto));
    }

    @GetMapping("/me")
    @Operation(summary = "Obtenir les notifications de l'utilisateur connecté")
    public ResponseEntity<Page<NotificationResponseDto>> getForMe(
            Authentication authentication,
            @PageableDefault(size = 20) Pageable pageable) {
        User user = resolveCurrentUser(authentication);
        if (user == null) {
            return ResponseEntity.ok(new PageImpl<>(Collections.emptyList(), pageable, 0));
        }
        return ResponseEntity.ok(notificationService.getForUser(user.getId(), pageable));
    }

    @GetMapping("/me/unread")
    @Operation(summary = "Obtenir les notifications non lues de l'utilisateur connecté")
    public ResponseEntity<Page<NotificationResponseDto>> getUnreadForMe(
            Authentication authentication,
            @PageableDefault(size = 20) Pageable pageable) {
        User user = resolveCurrentUser(authentication);
        if (user == null) {
            return ResponseEntity.ok(new PageImpl<>(Collections.emptyList(), pageable, 0));
        }
        return ResponseEntity.ok(notificationService.getUnreadForUser(user.getId(), pageable));
    }

    @GetMapping("/me/unread/count")
    @Operation(summary = "Compter les notifications non lues de l'utilisateur connecté")
    public ResponseEntity<UnreadCountDto> countUnreadForMe(Authentication authentication) {
        User user = resolveCurrentUser(authentication);
        long count = user != null ? notificationService.countUnread(user.getId()) : 0L;
        return ResponseEntity.ok(UnreadCountDto.builder().unreadCount(count).build());
    }

    @PatchMapping("/me/read-all")
    @Operation(summary = "Marquer toutes les notifications de l'utilisateur connecté comme lues")
    public ResponseEntity<Void> markAllAsReadForMe(Authentication authentication) {
        User user = resolveCurrentUser(authentication);
        if (user != null) {
            notificationService.markAllAsRead(user.getId());
        }
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/user/{userId}")
    @Operation(summary = "Obtenir les notifications d'un utilisateur par son ID")
    public ResponseEntity<Page<NotificationResponseDto>> getForUser(
            @PathVariable UUID userId,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(notificationService.getForUser(userId, pageable));
    }

    @GetMapping("/user/{userId}/unread")
    @Operation(summary = "Obtenir les notifications non lues d'un utilisateur")
    public ResponseEntity<Page<NotificationResponseDto>> getUnreadForUser(
            @PathVariable UUID userId,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(notificationService.getUnreadForUser(userId, pageable));
    }

    @GetMapping("/user/{userId}/unread/count")
    @Operation(summary = "Compter les notifications non lues d'un utilisateur")
    public ResponseEntity<UnreadCountDto> countUnread(@PathVariable UUID userId) {
        long count = notificationService.countUnread(userId);
        return ResponseEntity.ok(UnreadCountDto.builder().unreadCount(count).build());
    }

    @PatchMapping("/{id}/read")
    @Operation(summary = "Marquer une notification comme lue")
    public ResponseEntity<NotificationResponseDto> markAsRead(@PathVariable UUID id) {
        return ResponseEntity.ok(notificationService.markAsRead(id));
    }

    @PatchMapping("/user/{userId}/read-all")
    @Operation(summary = "Marquer toutes les notifications d'un utilisateur comme lues")
    public ResponseEntity<Void> markAllAsRead(@PathVariable UUID userId) {
        notificationService.markAllAsRead(userId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Supprimer une notification")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        notificationService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
