package com.copilote.antifraud.backend.transaction.event;

import com.copilote.antifraud.backend.transaction.service.RiskAlertTriggerService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Listens for TransactionCreatedEvent and runs risk evaluation
 * AFTER the bank transaction has committed.
 * This guarantees the transaction row is visible in the DB
 * when the risk engine queries it.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class TransactionCreatedEventListener {

    private final RiskAlertTriggerService riskAlertTriggerService;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onTransactionCreated(TransactionCreatedEvent event) {
        log.debug("AFTER_COMMIT: evaluation risque pour transaction {}", event.transactionId());
        riskAlertTriggerService.evaluateAndAlert(event.transactionId(), event.clientId());
    }
}
