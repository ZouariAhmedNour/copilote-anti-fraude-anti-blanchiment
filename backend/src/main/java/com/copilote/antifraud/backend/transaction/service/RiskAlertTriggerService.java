package com.copilote.antifraud.backend.transaction.service;

import com.copilote.antifraud.backend.alert.dto.request.CreateAlertRequestDto;
import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import com.copilote.antifraud.backend.alert.service.AlertService;
import com.copilote.antifraud.backend.risk.dto.response.RiskAssessmentResponseDto;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import com.copilote.antifraud.backend.risk.service.RiskEngineService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/**
 * Service dédié au déclenchement de l'évaluation de risque et des alertes
 * automatiques après la création d'une transaction.
 *
 * Utilise REQUIRES_NEW pour s'exécuter dans sa propre transaction,
 * complètement indépendante de la transaction de création de la transaction.
 * Cela garantit qu'une erreur ici n'annule jamais la transaction bancaire.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RiskAlertTriggerService {

    private final RiskEngineService riskEngineService;
    private final AlertService alertService;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void evaluateAndAlert(Long transactionId, Long clientId) {
        try {
            RiskAssessmentResponseDto assessment =
                    riskEngineService.evaluateTransaction(transactionId);

            if (Boolean.TRUE.equals(assessment.getAlertTriggered())) {
                AlertSeverity severity =
                        mapRiskLevelToAlertSeverity(assessment.getRiskLevel());

                String title = "Alerte Fraude : " +
                        (assessment.getRiskLevel() != null
                                ? assessment.getRiskLevel().getLabel()
                                : "Suspicion detectee");

                String description = assessment.getAlertReason() != null
                        ? assessment.getAlertReason()
                        : "Anomalie comportementale detectee automatiquement (Score: "
                          + assessment.getTotalScore() + "/100)";

                CreateAlertRequestDto alertDto = CreateAlertRequestDto.builder()
                        .title(title)
                        .description(description)
                        .severity(severity)
                        .riskScore(assessment.getTotalScore() != null
                                ? BigDecimal.valueOf(assessment.getTotalScore())
                                : BigDecimal.valueOf(70))
                        .clientId(clientId)
                        .transactionId(transactionId)
                        .build();

                alertService.create(alertDto);

                log.warn(
                        "Alerte auto creee pour transaction {} (client {}) — Score: {}, Severite: {}",
                        transactionId, clientId, assessment.getTotalScore(), severity
                );

            } else {
                log.info(
                        "Transaction {} conforme (Score: {})",
                        transactionId, assessment.getTotalScore()
                );
            }

        } catch (Exception ex) {
            log.error(
                    "Echec evaluation risque auto pour transaction {}: {}",
                    transactionId, ex.getMessage(), ex
            );
        }
    }

    private AlertSeverity mapRiskLevelToAlertSeverity(RiskLevel level) {
        if (level == null) {
            return AlertSeverity.MEDIUM;
        }
        return switch (level) {
            case CRITICAL -> AlertSeverity.CRITICAL;
            case HIGH     -> AlertSeverity.HIGH;
            case MEDIUM   -> AlertSeverity.MEDIUM;
            case NORMAL   -> AlertSeverity.LOW;
        };
    }
}
