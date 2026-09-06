package com.copilote.antifraud.backend.alert.dto.request;

import com.copilote.antifraud.backend.alert.enums.AlertStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateAlertStatusDto {

    @NotNull(message = "Status is required")
    private AlertStatus status;

    private String comment;
}
