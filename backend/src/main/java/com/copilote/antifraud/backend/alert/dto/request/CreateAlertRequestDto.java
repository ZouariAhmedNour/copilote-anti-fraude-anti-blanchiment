package com.copilote.antifraud.backend.alert.dto.request;

import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateAlertRequestDto {

    @NotBlank(message = "Title is required")
    private String title;

    private String description;

    @NotNull(message = "Severity is required")
    private AlertSeverity severity;

    @NotNull(message = "Risk score is required")
    @DecimalMin("0.0")
    @DecimalMax("100.0")
    private BigDecimal riskScore;

    private Long clientId;

    private Long transactionId;

    private UUID assignedToId;
}
