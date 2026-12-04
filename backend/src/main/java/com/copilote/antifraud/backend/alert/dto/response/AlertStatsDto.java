package com.copilote.antifraud.backend.alert.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AlertStatsDto {
    private long totalAlerts;
    private long newAlerts;
    private long assignedAlerts;
    private long underReviewAlerts;
    private long resolvedAlerts;
    private long falsePositiveAlerts;
    private long escalatedAlerts;
    private long criticalSeverityAlerts;
    private long highSeverityAlerts;
}
