package com.copilote.antifraud.backend.behavior.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Creneau horaire observe dans la baseline du client")
public class UsualHourDto {

    @Schema(description = "Heure du jour, 0 a 23", example = "14")
    private Integer hour;

    @Schema(description = "Nombre de transactions sur ce creneau dans la baseline", example = "5")
    private Integer occurrenceCount;

    @Schema(description = "Jours calendaires distincts concernes", example = "5")
    private Integer distinctDays;

    @Schema(description = "Part des transactions de la baseline, entre 0 et 1", example = "0.3571")
    private Double share;

    @Schema(description = "Vrai si le creneau a franchi tous les criteres de maturation", example = "true")
    private Boolean usual;

    private LocalDateTime firstSeen;

    private LocalDateTime lastSeen;
}