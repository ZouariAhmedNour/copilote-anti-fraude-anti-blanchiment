package com.copilote.antifraud.backend.user.repository;

import com.copilote.antifraud.backend.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByKeycloakUserId(UUID keycloakUserId);

    boolean existsByKeycloakUserId(UUID keycloakUserId);
}