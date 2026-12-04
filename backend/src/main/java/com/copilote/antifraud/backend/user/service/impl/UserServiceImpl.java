package com.copilote.antifraud.backend.user.service.impl;

import com.copilote.antifraud.backend.auth.security.CurrentUser;
import com.copilote.antifraud.backend.auth.service.KeycloakAdminService;
import com.copilote.antifraud.backend.enums.Role;
import com.copilote.antifraud.backend.user.dto.CreateUserRequest;
import com.copilote.antifraud.backend.user.dto.UpdateUserRequest;
import com.copilote.antifraud.backend.user.dto.UserResponse;
import com.copilote.antifraud.backend.user.entity.User;
import com.copilote.antifraud.backend.user.exception.EmailAlreadyExistsException;
import com.copilote.antifraud.backend.user.exception.UserCreationException;
import com.copilote.antifraud.backend.user.exception.UserNotFoundException;
import com.copilote.antifraud.backend.user.repository.UserRepository;
import com.copilote.antifraud.backend.user.service.UserService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final KeycloakAdminService keycloakAdminService;

    @Override
    public UserResponse createUser(CreateUserRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new EmailAlreadyExistsException(request.getEmail());
        }

        // Correctif 1 : SUPER_ADMIN ne se cree jamais via l'API, uniquement via le seed manuel Keycloak
        if (request.getRole() == Role.SUPER_ADMIN) {
            throw new IllegalArgumentException("SUPER_ADMIN cannot be created through this endpoint");
        }

        UUID keycloakUserId = keycloakAdminService.createKeycloakUser(request);
        log.info("Keycloak user created: {}", keycloakUserId);

        try {
            User user = User.builder()
                    .firstName(request.getFirstName())
                    .lastName(request.getLastName())
                    .email(request.getEmail())
                    .keycloakUserId(keycloakUserId)
                    .phone(request.getPhone())
                    .role(request.getRole())
                    .createdBy(currentUserEmail())
                    .build();
            // status/createdAt : gérés par @PrePersist sur l'entité, volontairement non fixés ici

            // saveAndFlush : force l'INSERT immédiat dans ce try, au lieu de laisser Hibernate
            // le différer jusqu'au commit du proxy @Transactional (hors de portée de ce catch)
            User savedUser = userRepository.saveAndFlush(user);
            log.info("User persisted in DB: {}", savedUser.getId());
            return toResponse(savedUser);

        } catch (RuntimeException dbException) {
            compensateKeycloakCreation(keycloakUserId, dbException);
            throw new UserCreationException(
                    "User creation failed and was rolled back: " + dbException.getMessage(), dbException);
        }
    }

    /**
     * Compense la création Keycloak si la persistance DB échoue.
     * Isolée pour ne jamais laisser une erreur de rollback masquer l'erreur d'origine.
     */
    private void compensateKeycloakCreation(UUID keycloakUserId, Throwable originalCause) {
        try {
            keycloakAdminService.deleteKeycloakUser(keycloakUserId);
            log.warn("Rollback OK: Keycloak user {} deleted after DB failure", keycloakUserId, originalCause);
        } catch (RuntimeException rollbackException) {
            log.error("CRITICAL — orphaned Keycloak user {} could NOT be rolled back. " +
                            "Manual cleanup required. DB cause: {}",
                    keycloakUserId, originalCause.getMessage(), rollbackException);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserById(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));
        return toResponse(user);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public UserResponse updateUser(UUID id, UpdateUserRequest request) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));

        if (request.getRole() == Role.SUPER_ADMIN) {
            throw new IllegalArgumentException("SUPER_ADMIN cannot be assigned through this endpoint");
        }

        userRepository.findByEmail(request.getEmail())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new EmailAlreadyExistsException(request.getEmail());
                });

        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());
        user.setRole(request.getRole());
        user.setStatus(request.getStatus());
        user.setUpdatedBy(currentUserEmail());

        User updatedUser = userRepository.save(user);

        return toResponse(updatedUser);
    }

    @Override
    public void deleteUser(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));

        // Ordre volontaire : DB d'abord, Keycloak ensuite. Si la suppression DB échoue,
        // @Transactional rollback tout seul et Keycloak n'a jamais été touché.
        userRepository.delete(user);
        keycloakAdminService.deleteKeycloakUser(user.getKeycloakUserId());
    }

    private String currentUserEmail() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof Jwt jwt) {
            String email = jwt.getClaimAsString("email");
            if (email != null && !email.isBlank()) {
                return email;
            }
            String username = jwt.getClaimAsString("preferred_username");
            if (username != null && !username.isBlank()) {
                return username;
            }
            if (jwt.getSubject() != null && !jwt.getSubject().isBlank()) {
                return jwt.getSubject();
            }
        }
        return "system";
    }

    private UserResponse toResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .keycloakUserId(user.getKeycloakUserId())
                .phone(user.getPhone())
                .role(user.getRole())
                .status(user.getStatus())
                .createdBy(user.getCreatedBy())
                .updatedBy(user.getUpdatedBy())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .lastLogin(user.getLastLogin())
                .build();
    }
}