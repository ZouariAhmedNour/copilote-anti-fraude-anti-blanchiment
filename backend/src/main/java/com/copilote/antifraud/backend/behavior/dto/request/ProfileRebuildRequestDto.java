package com.copilote.antifraud.backend.behavior.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.*;

/**
 * Surcharges ponctuelles pour un recalcul.
 * Les deux champs sont optionnels : {@code null} signifie "garder la valeur
 * configuree dans {@code behavior.*}".
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Parametres optionnels d'un recalcul de profil")
public class ProfileRebuildRequestDto {

    @Min(value = 1, message = "windowDays doit etre au moins 1")
    @Max(value = 3650, message = "windowDays ne peut depasser 3650")
    @Schema(description = "Profondeur d'historique a considerer, en jours", example = "90")
    private Integer windowDays;

    @Min(value = 0, message = "maturityDays doit etre positif ou nul")
    @Max(value = 365, message = "maturityDays ne peut depasser 365")
    @Schema(description = """
            Duree de la zone recente exclue de la baseline, en jours.
            Doit rester strictement inferieure a windowDays.
            Mettre 0 desactive le decalage : a reserver a des tests, car la
            baseline peut alors absorber une attaque en cours.
            """, example = "7")
    private Integer maturityDays;
}