package com.copilote.antifraud.backend.behavior.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.*;

/**
 * Optional body for a profile rebuild. When {@code windowDays} is null, the
 * configured default ({@code behavior.window-days}) is used.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Parametres optionnels de recalcul d'un profil comportemental")
public class ProfileRebuildRequestDto {

    @Min(value = 1, message = "windowDays doit etre >= 1")
    @Max(value = 3650, message = "windowDays doit etre <= 3650")
    @Schema(description = "Longueur de la fenetre glissante en jours. Si absent, la valeur par defaut est utilisee.",
            example = "90")
    private Integer windowDays;
}
