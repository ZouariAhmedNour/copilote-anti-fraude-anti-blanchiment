package com.copilote.antifraud.backend.alert.service;

import com.copilote.antifraud.backend.alert.dto.request.AssignAlertRequestDto;
import com.copilote.antifraud.backend.alert.dto.request.CreateAlertRequestDto;
import com.copilote.antifraud.backend.alert.dto.request.UpdateAlertStatusDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertDetailResponseDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertResponseDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertStatsDto;
import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import com.copilote.antifraud.backend.alert.enums.AlertStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.UUID;

public interface AlertService {

    AlertResponseDto create(CreateAlertRequestDto dto);

    AlertDetailResponseDto getById(UUID id);

    Page<AlertResponseDto> search(
            AlertStatus status,
            AlertSeverity severity,
            Long clientId,
            UUID assignedToId,
            String query,
            Pageable pageable
    );

    AlertDetailResponseDto assign(UUID id, AssignAlertRequestDto dto, UUID currentUserId);

    AlertDetailResponseDto updateStatus(UUID id, UpdateAlertStatusDto dto, UUID currentUserId);

    AlertStatsDto getStats();

    AlertResponseDto triggerFromTransaction(Long transactionId, String title, String reason, AlertSeverity severity, BigDecimal riskScore);
}
