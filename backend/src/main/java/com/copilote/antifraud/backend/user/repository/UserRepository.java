package com.copilote.antifraud.backend.user.repository;

import com.copilote.antifraud.backend.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import com.copilote.antifraud.backend.enums.Role;
import com.copilote.antifraud.backend.enums.UserStatus;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByKeycloakUserId(UUID keycloakUserId);

    boolean existsByKeycloakUserId(UUID keycloakUserId);

    List<User> findByRoleInAndStatus(Collection<Role> roles, UserStatus status);

    List<User> findByRoleIn(Collection<Role> roles);
}