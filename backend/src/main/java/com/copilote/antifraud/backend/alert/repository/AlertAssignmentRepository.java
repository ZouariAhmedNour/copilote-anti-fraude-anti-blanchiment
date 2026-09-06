package com.copilote.antifraud.backend.alert.repository;

import com.copilote.antifraud.backend.alert.entity.AlertAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AlertAssignmentRepository extends JpaRepository<AlertAssignment, UUID> {

    List<AlertAssignment> findByAlertIdOrderByAssignedAtDesc(UUID alertId);

    List<AlertAssignment> findByAssignedToIdOrderByAssignedAtDesc(UUID userId);
}
