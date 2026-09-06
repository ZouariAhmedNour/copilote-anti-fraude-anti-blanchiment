package com.copilote.antifraud.backend.alert.dto.response;

import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import com.copilote.antifraud.backend.alert.enums.AlertStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AlertResponseDto {
    private UUID id;
    private String reference;
    private String title;
    private String description;
    private AlertSeverity severity;
    private AlertStatus status;
    private BigDecimal riskScore;
    
    // Denormalized client summary
    private Long clientId;
    private String clientName;
    private String clientEmail;
    
    // Denormalized transaction summary
    private Long transactionId;
    private String transactionReference;
    private BigDecimal transactionAmount;
    private String transactionCurrency;
    
    // Denormalized assignee summary
    private UUID assignedToId;
    private String assignedToName;
    private String assignedToEmail;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
