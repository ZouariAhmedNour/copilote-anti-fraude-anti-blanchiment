package com.copilote.antifraud.backend.alert.dto.response;

import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import com.copilote.antifraud.backend.alert.enums.AlertStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AlertDetailResponseDto {
    private UUID id;
    private String reference;
    private String title;
    private String description;
    private AlertSeverity severity;
    private AlertStatus status;
    private BigDecimal riskScore;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Client details
    private Long clientId;
    private String clientFirstName;
    private String clientLastName;
    private String clientEmail;
    private String clientPhone;
    private String clientIdentityNumber;
    private BigDecimal clientRiskScore;

    // Transaction details
    private Long transactionId;
    private String transactionReference;
    private BigDecimal transactionAmount;
    private String transactionCurrency;
    private String transactionMotif;
    private String transactionType;
    private String transactionStatus;
    private LocalDateTime transactionDate;
    private String sourceAccountNumber;
    private String beneficiaryName;
    private String beneficiaryBank;
    private String beneficiaryCountry;

    // Assignee details
    private UUID assignedToId;
    private String assignedToName;
    private String assignedToEmail;
    private String assignedToRole;

    // Assignment history
    private List<AlertAssignmentResponseDto> assignments;

    // Investigation case link
    private Long investigationCaseId;
    private String investigationCaseReference;
}
