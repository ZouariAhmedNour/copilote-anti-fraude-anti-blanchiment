package com.copilote.antifraud.backend.behavior.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Pays de destination observe dans la baseline du client")
public class UsualCountryDto {

    @Schema(description = "Pays tel qu'enregistre sur le beneficiaire", example = "Tunisie")
    private String country;

    @Schema(description = "Nombre de transactions vers ce pays dans la baseline", example = "12")
    private Integer occurrenceCount;

    @Schema(description = "Jours calendaires distincts concernes : critere anti-rafale", example = "7")
    private Integer distinctDays;

    @Schema(description = "Part des transactions de la baseline, entre 0 et 1", example = "0.8571")
    private Double share;

    @Schema(description = "Vrai si le pays a franchi tous les criteres de maturation", example = "true")
    private Boolean usual;

    private LocalDateTime firstSeen;

    private LocalDateTime lastSeen;
}