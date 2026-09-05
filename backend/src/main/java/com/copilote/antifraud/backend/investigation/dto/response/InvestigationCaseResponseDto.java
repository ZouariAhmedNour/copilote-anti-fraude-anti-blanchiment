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
import java.util.List;

/**
 * Le dossier complet : ce que l'analyste ouvre.
 *
 * <p>{@code alerts} est charge par UNE requete de projection qui joint la
 * transaction et le beneficiaire. C'est le point ou un N+1 aurait ete le plus
 * couteux : un dossier de trente alertes aurait declenche soixante et une
 * requetes.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InvestigationCaseResponseDto {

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

    private LocalDateTime firstAlertAt;
    private LocalDateTime lastAlertAt;

    private String assignedTo;
    private String resolution;

    private LocalDateTime openedAt;
    private LocalDateTime closedAt;
    private LocalDateTime updatedAt;

    /** Les alertes du dossier, la plus grave d'abord. */
    private List<CaseAlertResponseDto> alerts;

    /** Combien d'alertes restent a qualifier, et dans quel sens ont tranche les autres. */
    private List<VerdictCountDto> verdictCounts;

    /** Nombre de messages echanges avec le copilote sur ce dossier. */
    private Long copilotMessageCount;
}
