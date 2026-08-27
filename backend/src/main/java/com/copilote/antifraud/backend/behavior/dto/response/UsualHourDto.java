package com.copilote.antifraud.backend.behavior.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.math.BigDecimal;

/**
 * Distribution of the client's transactions for a given hour of day.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Heure observee dans le profil comportemental (0..23)")
public class UsualHourDto {

    @Schema(description = "Heure du jour, 0..23", example = "14")
    private Integer hour;

    @Schema(description = "Nombre d'occurrences dans la fenetre", example = "18")
    private Integer occurrenceCount;

    @Schema(description = "Part du volume (0..1)", example = "0.3000")
    private BigDecimal share;

    @Schema(description = "Vrai si l'heure atteint le seuil d'habitude", example = "true")
    private Boolean usual;
}
