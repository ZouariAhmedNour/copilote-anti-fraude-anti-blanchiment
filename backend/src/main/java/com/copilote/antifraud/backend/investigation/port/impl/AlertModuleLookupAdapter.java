package com.copilote.antifraud.backend.investigation.port.impl;

import com.copilote.antifraud.backend.alert.entity.Alert;
import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import com.copilote.antifraud.backend.alert.repository.AlertRepository;
import com.copilote.antifraud.backend.investigation.port.AlertLookupPort;
import com.copilote.antifraud.backend.investigation.port.AlertSnapshot;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import com.copilote.antifraud.backend.risk.repository.RiskAssessmentRepository;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Implémentation officielle du port d'alerte, branchée sur le module d'alertes {@link AlertRepository}
 * avec repli automatique sur {@link RiskAssessmentRepository} si aucune alerte n'a encore été persistée.
 */
@Component
@Primary
@RequiredArgsConstructor
@Slf4j
public class AlertModuleLookupAdapter implements AlertLookupPort {

    private final AlertRepository alertRepository;
    private final RiskAssessmentRepository assessmentRepository;

    @PostConstruct
    void init() {
        log.info("Module investigation : port d'alerte branché avec succès sur AlertRepository (Module Alertes).");
    }

    @Override
    public Optional<AlertSnapshot> findByTransactionId(Long transactionId) {
        if (transactionId == null) {
            return Optional.empty();
        }

        // 1. Chercher dans les alertes métier réelles
        Optional<Alert> alertOpt = alertRepository.findFirstByTransactionIdOrderByCreatedAtDesc(transactionId);
        if (alertOpt.isPresent()) {
            Alert a = alertOpt.get();
            RiskLevel riskLevel = mapSeverityToRiskLevel(a.getSeverity());
            Integer score = a.getRiskScore() != null ? a.getRiskScore().intValue() : 50;
            Long clientId = a.getClient() != null ? a.getClient().getId() : null;
            Long numericAlertId = Math.abs(a.getId().getMostSignificantBits());
            String reason = a.getDescription() != null ? a.getDescription() : a.getTitle();

            return Optional.of(new AlertSnapshot(
                    numericAlertId,
                    transactionId,
                    clientId,
                    score,
                    riskLevel,
                    reason,
                    a.getCreatedAt()
            ));
        }

        // 2. Fallback sur risk_assessment pour compatibilité screening instantané
        return assessmentRepository.findByTransactionId(transactionId)
                .filter(assessment -> Boolean.TRUE.equals(assessment.getAlertTriggered()))
                .map(assessment -> new AlertSnapshot(
                        assessment.getId(),
                        assessment.getTransactionId(),
                        assessment.getClientId(),
                        assessment.getTotalScore(),
                        assessment.getRiskLevel(),
                        assessment.getAlertReason(),
                        assessment.getEvaluatedAt()
                ));
    }

    @Override
    public String sourceName() {
        return "alert_module (AlertRepository) + fallback risk_assessment";
    }

    private RiskLevel mapSeverityToRiskLevel(AlertSeverity severity) {
        if (severity == null) return RiskLevel.MEDIUM;
        return switch (severity) {
            case CRITICAL -> RiskLevel.CRITICAL;
            case HIGH -> RiskLevel.HIGH;
            case MEDIUM -> RiskLevel.MEDIUM;
            case LOW -> RiskLevel.NORMAL;
        };
    }
}
