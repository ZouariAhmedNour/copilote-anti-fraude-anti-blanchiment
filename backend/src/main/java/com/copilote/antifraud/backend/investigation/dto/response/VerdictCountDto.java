package com.copilote.antifraud.backend.investigation.dto.response;

import com.copilote.antifraud.backend.investigation.enums.AlertVerdict;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Nombre d'alertes par verdict dans un dossier. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VerdictCountDto {

    private AlertVerdict verdict;

    /** Libelle francais pret a afficher. */
    private String verdictLabel;

    private Long total;
}
