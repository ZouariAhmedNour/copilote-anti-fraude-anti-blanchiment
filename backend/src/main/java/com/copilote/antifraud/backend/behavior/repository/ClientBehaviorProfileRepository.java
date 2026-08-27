package com.copilote.antifraud.backend.behavior.repository;

import com.copilote.antifraud.backend.behavior.entity.ClientBehaviorProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ClientBehaviorProfileRepository extends JpaRepository<ClientBehaviorProfile, Long> {

    Optional<ClientBehaviorProfile> findByClientId(Long clientId);

    boolean existsByClientId(Long clientId);
}