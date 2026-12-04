package com.copilote.antifraud.backend.alert.repository;

import com.copilote.antifraud.backend.alert.entity.Alert;
import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import com.copilote.antifraud.backend.alert.enums.AlertStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface AlertRepository extends JpaRepository<Alert, UUID>, JpaSpecificationExecutor<Alert> {

    Optional<Alert> findByReference(String reference);

    boolean existsByReference(String reference);

    Page<Alert> findByStatus(AlertStatus status, Pageable pageable);

    Page<Alert> findBySeverity(AlertSeverity severity, Pageable pageable);

    Page<Alert> findByAssignedToId(UUID assignedToId, Pageable pageable);

    Page<Alert> findByClientId(Long clientId, Pageable pageable);

    long countByStatus(AlertStatus status);

    long countBySeverity(AlertSeverity severity);

    @Query("SELECT COUNT(a) FROM Alert a WHERE a.assignedTo.id = :userId AND a.status IN ('NEW', 'ASSIGNED', 'UNDER_REVIEW')")
    long countActiveForUser(@Param("userId") UUID userId);

    Optional<Alert> findFirstByTransactionIdOrderByCreatedAtDesc(Long transactionId);

    Optional<Alert> findFirstByClientIdOrderByCreatedAtDesc(Long clientId);
}
