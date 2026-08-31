package com.copilote.antifraud.backend.behavior.dto.response;

import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Nombre de profils portant un statut donne")
public class BehaviorStatusCountDto {

    @Schema(description = "Statut comportemental", example = "HIGH_RISK")
    private BehaviorStatus status;

    @Schema(description = "Nombre de clients concernes", example = "3")
    private Long total;
}