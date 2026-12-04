package com.copilote.antifraud.backend.alert.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssignAlertRequestDto {

    @NotNull(message = "Assigned to user ID is required")
    private UUID assignedToId;

    private String reason;
}
