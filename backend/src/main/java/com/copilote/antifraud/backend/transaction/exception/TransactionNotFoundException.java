package com.copilote.antifraud.backend.transaction.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class TransactionNotFoundException extends RuntimeException {

    public TransactionNotFoundException(Long id) {
        super("Transaction introuvable avec l'id : " + id);
    }

    public TransactionNotFoundException(String reference) {
        super("Transaction introuvable avec la référence : " + reference);
    }
}