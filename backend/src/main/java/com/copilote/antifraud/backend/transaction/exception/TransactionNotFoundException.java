package com.copilote.antifraud.backend.transaction.exception;

public class TransactionNotFoundException extends RuntimeException {

    public TransactionNotFoundException(Long id) {
        super("Transaction introuvable avec l'id : " + id);
    }

    public TransactionNotFoundException(String reference) {
        super("Transaction introuvable avec la référence : " + reference);
    }
}