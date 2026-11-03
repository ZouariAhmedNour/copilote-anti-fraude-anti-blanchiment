package com.copilote.antifraud.backend.alert.service;

import com.copilote.antifraud.backend.alert.dto.request.CreateAlertRequestDto;
import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import com.copilote.antifraud.backend.alert.repository.AlertRepository;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import com.copilote.antifraud.backend.risk.event.AlertTriggeredEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/**
 * Transforme une evaluation de risque declenchante en alerte du module Alertes
 * (table {@code alerts}) + notifications.
 *
 * <p>Avant, seule la creation d'une transaction via l'API produisait une alerte.
 * Le scan manuel, la re-evaluation apres recalcul de profil et les donnees
 * seedees passaient par le moteur sans jamais remplir le volet Alertes.</p>
 *
 * <p>Idempotent : une seule alerte par transaction.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AlertAutoCreationService {

    private final AlertService alertService;
    private final AlertRepository alertRepository;

    /** REQUIRES_NEW : appele depuis un listener AFTER_COMMIT, ou la transaction d'origine est deja terminee. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void ensureAlert(AlertTriggeredEvent event) {
        if (event.transactionId() == null) {
            return;
        }
        if (alertRepository.findFirstByTransactionIdOrderByCreatedAtDesc(event.transactionId()).isPresent()) {
            log.debug("Alerte deja existante pour la transaction {}", event.transactionId());
            return;
        }

        RiskLevel level = event.riskLevel();
        String title = "Alerte Fraude : " + (level != null ? level.getLabel() : "Suspicion detectee");
        String description = event.reason() != null
                ? event.reason()
                : "Anomalie detectee automatiquement (Score: " + event.totalScore() + "/100)";
        int score = event.totalScore() != null ? Math.max(0, Math.min(100, event.totalScore())) : 70;

        alertService.create(CreateAlertRequestDto.builder()
                .title(title)
                .description(description.length() > 1000 ? description.substring(0, 997) + "..." : description)
                .severity(toSeverity(level))
                .riskScore(BigDecimal.valueOf(score))
                .clientId(event.clientId())
                .transactionId(event.transactionId())
                .build());

        log.warn("Alerte creee pour la transaction {} (client {}) — score {}, niveau {}",
                event.transactionId(), event.clientId(), score, level);
    }

    private AlertSeverity toSeverity(RiskLevel level) {
        if (level == null) {
            return AlertSeverity.MEDIUM;
        }
        return switch (level) {
            case CRITICAL -> AlertSeverity.CRITICAL;
            case HIGH -> AlertSeverity.HIGH;
            case MEDIUM -> AlertSeverity.MEDIUM;
            case NORMAL -> AlertSeverity.LOW;
        };
    }
}
