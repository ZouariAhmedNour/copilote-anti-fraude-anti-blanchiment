package com.copilote.antifraud.backend.transaction.event;

/**
 * Event published after a transaction is saved, used to trigger
 * risk evaluation asynchronously AFTER the bank transaction commits.
 */
public record TransactionCreatedEvent(Long transactionId, Long clientId) {}
