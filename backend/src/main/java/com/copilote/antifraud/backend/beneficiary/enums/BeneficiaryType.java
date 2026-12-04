package com.copilote.antifraud.backend.beneficiary.enums;

public enum BeneficiaryType {
    /** Le RIB saisi correspond a un compte existant dans la table Account -> Client deja connu. */
    INTERNAL,
    /** Le RIB saisi ne correspond a aucun compte existant, beneficiaire hors banque. */
    EXTERNAL
}
