package com.copilote.antifraud.backend.client.repository;

import com.copilote.antifraud.backend.client.models.Client;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * Repository for Client entity persistence operations.
 */
public interface ClientRepository extends JpaRepository<Client, Long> {

    Optional<Client> findByEmail(String email);

    Optional<Client> findByIdentityNumber(String identityNumber);

    boolean existsByEmail(String email);

    boolean existsByIdentityNumber(String identityNumber);

    Page<Client> findByLastNameContainingIgnoreCase(String lastName, Pageable pageable);

    Optional<Client> findByKeycloakId(String keycloakId);
}
