package com.copilote.antifraud.backend.alert.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AlertAssignmentResponseDto {
    private UUID id;
    private UUID alertId;
    private UUID assignedToId;
    private String assignedToName;
    private String assignedToEmail;
    private UUID assignedById;
    private String assignedByName;
    private LocalDateTime assignedAt;
    private LocalDateTime unassignedAt;
    private String reason;
}
