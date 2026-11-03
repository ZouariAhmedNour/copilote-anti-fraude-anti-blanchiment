package com.copilote.antifraud.backend.alert.event;

import com.copilote.antifraud.backend.alert.service.AlertAutoCreationService;
import com.copilote.antifraud.backend.risk.event.AlertTriggeredEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Cree l'alerte (table alerts) et les notifications pour TOUTE evaluation qui
 * declenche une alerte : creation de transaction, scan manuel, re-evaluation.
 *
 * <p>{@code HIGHEST_PRECEDENCE} : s'execute avant {@code AlertTriggeredListener}
 * du module investigation, qui retrouve ainsi l'alerte via AlertModuleLookupAdapter.</p>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AlertModuleSyncListener {

    private final AlertAutoCreationService alertAutoCreationService;

    @Order(Ordered.HIGHEST_PRECEDENCE)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onAlertTriggered(AlertTriggeredEvent event) {
        try {
            alertAutoCreationService.ensureAlert(event);
        } catch (RuntimeException ex) {
            log.error("Creation de l'alerte impossible pour la transaction {} : {}",
                    event.transactionId(), ex.getMessage(), ex);
        }
    }
}
