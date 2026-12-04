package com.copilote.antifraud.backend.client.repository;

import java.math.BigDecimal;

import org.springframework.transaction.annotation.Transactional;

import org.springframework.data.repository.query.Param;

import org.springframework.data.jpa.repository.Query;

import org.springframework.data.jpa.repository.Modifying;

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

    /**
     * Met a jour le seul score de risque, sans recharger l'entite : evite de
     * re-valider les autres champs (clients seedes en SQL incomplets, etc.).
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Transactional
    @Query("UPDATE Client c SET c.riskScore = :score WHERE c.id = :id")
    int updateRiskScore(@Param("id") Long id, @Param("score") BigDecimal score);
}
