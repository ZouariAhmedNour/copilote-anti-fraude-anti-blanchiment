package com.copilote.antifraud.backend.investigation.dto.response;

import com.copilote.antifraud.backend.investigation.enums.InvestigationPriority;
import com.copilote.antifraud.backend.investigation.enums.InvestigationStatus;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Ligne de la file de dossiers.
 *
 * <p>Servie uniquement par les compteurs denormalises du dossier : aucune
 * requete sur les alertes n'est declenchee pour construire cette liste. C'est ce
 * qui permet d'afficher deux cents dossiers en une seule requete.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InvestigationCaseSummaryDto {

    private Long id;
    private String reference;
    private Long clientId;

    private InvestigationStatus status;
    private String statusLabel;
    private InvestigationPriority priority;
    private String priorityLabel;

    private String title;

    private Integer alertCount;
    private BigDecimal totalAmount;
    private Integer maxRiskScore;
    private RiskLevel maxRiskLevel;
    private String maxRiskLevelLabel;

    /** Bornes de l'activite suspecte, prises sur les dates de transaction. */
    private LocalDateTime firstAlertAt;
    private LocalDateTime lastAlertAt;

    private String assignedTo;

    private LocalDateTime openedAt;
    private LocalDateTime updatedAt;
}
