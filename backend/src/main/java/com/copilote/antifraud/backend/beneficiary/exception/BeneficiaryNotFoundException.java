package com.copilote.antifraud.backend.beneficiary.exception;

public class BeneficiaryNotFoundException extends RuntimeException {

    public BeneficiaryNotFoundException(Long id) {
        super("Bénéficiaire introuvable avec l'id : " + id);
    }
}