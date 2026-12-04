package com.copilote.antifraud.backend.alert.mapper;

import com.copilote.antifraud.backend.alert.dto.response.AlertAssignmentResponseDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertDetailResponseDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertResponseDto;
import com.copilote.antifraud.backend.alert.entity.Alert;
import com.copilote.antifraud.backend.alert.entity.AlertAssignment;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Component
public class AlertMapper {

    public AlertResponseDto toDto(Alert alert) {
        if (alert == null) return null;

        String clientName = null;
        String clientEmail = null;
        Long clientId = null;
        if (alert.getClient() != null) {
            clientId = alert.getClient().getId();
            clientName = alert.getClient().getFirstName() + " " + alert.getClient().getLastName();
            clientEmail = alert.getClient().getEmail();
        }

        Long transactionId = null;
        String transactionReference = null;
        java.math.BigDecimal transactionAmount = null;
        String transactionCurrency = null;
        if (alert.getTransaction() != null) {
            transactionId = alert.getTransaction().getId();
            transactionReference = alert.getTransaction().getReference();
            transactionAmount = alert.getTransaction().getAmount();
            transactionCurrency = alert.getTransaction().getCurrency() != null ? alert.getTransaction().getCurrency().name() : null;
        }

        java.util.UUID assignedToId = null;
        String assignedToName = null;
        String assignedToEmail = null;
        if (alert.getAssignedTo() != null) {
            assignedToId = alert.getAssignedTo().getId();
            assignedToName = alert.getAssignedTo().getFirstName() + " " + alert.getAssignedTo().getLastName();
            assignedToEmail = alert.getAssignedTo().getEmail();
        }

        return AlertResponseDto.builder()
                .id(alert.getId())
                .reference(alert.getReference())
                .title(alert.getTitle())
                .description(alert.getDescription())
                .severity(alert.getSeverity())
                .status(alert.getStatus())
                .riskScore(alert.getRiskScore())
                .clientId(clientId)
                .clientName(clientName)
                .clientEmail(clientEmail)
                .transactionId(transactionId)
                .transactionReference(transactionReference)
                .transactionAmount(transactionAmount)
                .transactionCurrency(transactionCurrency)
                .assignedToId(assignedToId)
                .assignedToName(assignedToName)
                .assignedToEmail(assignedToEmail)
                .createdAt(alert.getCreatedAt())
                .updatedAt(alert.getUpdatedAt())
                .build();
    }

    public AlertDetailResponseDto toDetailDto(Alert alert, List<AlertAssignment> assignments) {
        return toDetailDto(alert, assignments, null, null);
    }

    public AlertDetailResponseDto toDetailDto(Alert alert, List<AlertAssignment> assignments, Long investigationCaseId, String investigationCaseReference) {
        if (alert == null) return null;

        var builder = AlertDetailResponseDto.builder()
                .id(alert.getId())
                .reference(alert.getReference())
                .title(alert.getTitle())
                .description(alert.getDescription())
                .severity(alert.getSeverity())
                .status(alert.getStatus())
                .riskScore(alert.getRiskScore())
                .createdAt(alert.getCreatedAt())
                .updatedAt(alert.getUpdatedAt())
                .investigationCaseId(investigationCaseId)
                .investigationCaseReference(investigationCaseReference);

        if (alert.getClient() != null) {
            var c = alert.getClient();
            builder.clientId(c.getId())
                    .clientFirstName(c.getFirstName())
                    .clientLastName(c.getLastName())
                    .clientEmail(c.getEmail())
                    .clientPhone(c.getPhoneNumber())
                    .clientIdentityNumber(c.getIdentityNumber())
                    .clientRiskScore(c.getRiskScore());
        }

        if (alert.getTransaction() != null) {
            var t = alert.getTransaction();
            builder.transactionId(t.getId())
                    .transactionReference(t.getReference())
                    .transactionAmount(t.getAmount())
                    .transactionCurrency(t.getCurrency() != null ? t.getCurrency().name() : null)
                    .transactionMotif(t.getMotif())
                    .transactionType(t.getType() != null ? t.getType().name() : null)
                    .transactionStatus(t.getStatus() != null ? t.getStatus().name() : null)
                    .transactionDate(t.getTransactionDate());

            if (t.getSourceAccount() != null) {
                builder.sourceAccountNumber(t.getSourceAccount().getAccountNumber());
            }

            if (t.getBeneficiary() != null) {
                builder.beneficiaryName(t.getBeneficiary().getFullName())
                        .beneficiaryBank(t.getBeneficiary().getBankName())
                        .beneficiaryCountry(t.getBeneficiary().getCountry());
            }
        }

        if (alert.getAssignedTo() != null) {
            var u = alert.getAssignedTo();
            builder.assignedToId(u.getId())
                    .assignedToName(u.getFirstName() + " " + u.getLastName())
                    .assignedToEmail(u.getEmail())
                    .assignedToRole(u.getRole() != null ? u.getRole().name() : null);
        }

        if (assignments != null) {
            builder.assignments(assignments.stream().map(this::toAssignmentDto).collect(Collectors.toList()));
        } else {
            builder.assignments(Collections.emptyList());
        }

        return builder.build();
    }

    public AlertAssignmentResponseDto toAssignmentDto(AlertAssignment assignment) {
        if (assignment == null) return null;

        String assignedToName = null;
        String assignedToEmail = null;
        if (assignment.getAssignedTo() != null) {
            assignedToName = assignment.getAssignedTo().getFirstName() + " " + assignment.getAssignedTo().getLastName();
            assignedToEmail = assignment.getAssignedTo().getEmail();
        }

        String assignedByName = null;
        if (assignment.getAssignedBy() != null) {
            assignedByName = assignment.getAssignedBy().getFirstName() + " " + assignment.getAssignedBy().getLastName();
        }

        return AlertAssignmentResponseDto.builder()
                .id(assignment.getId())
                .alertId(assignment.getAlert() != null ? assignment.getAlert().getId() : null)
                .assignedToId(assignment.getAssignedTo() != null ? assignment.getAssignedTo().getId() : null)
                .assignedToName(assignedToName)
                .assignedToEmail(assignedToEmail)
                .assignedById(assignment.getAssignedBy() != null ? assignment.getAssignedBy().getId() : null)
                .assignedByName(assignedByName)
                .assignedAt(assignment.getAssignedAt())
                .unassignedAt(assignment.getUnassignedAt())
                .reason(assignment.getReason())
                .build();
    }
}
