package com.copilote.antifraud.backend.behavior.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * A destination country of the client's profile with its usage statistics.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Pays observe dans le profil comportemental")
public class UsualCountryDto {

    @Schema(example = "Tunisie")
    private String country;

    @Schema(description = "Nombre d'occurrences dans la fenetre", example = "42")
    private Integer occurrenceCount;

    @Schema(description = "Part du volume (0..1)", example = "0.9500")
    private BigDecimal share;

    @Schema(description = "Vrai si le pays atteint le seuil d'habitude", example = "true")
    private Boolean usual;

    private LocalDateTime firstSeen;

    private LocalDateTime lastSeen;
}
