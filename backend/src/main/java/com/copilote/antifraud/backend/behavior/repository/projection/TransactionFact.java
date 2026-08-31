package com.copilote.antifraud.backend.behavior.repository.projection;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Vue minimale d'une transaction pour le calcul comportemental.
 *
 * <p>Projection d'interface Spring Data : Hibernate ne selectionne que les sept
 * colonnes ci-dessous et ne materialise <b>aucune entite</b>. Charger des
 * {@code Transaction} completes ferait remonter le compte source, le
 * beneficiaire, le client et la devise pour chaque ligne — sur un client a
 * 50 000 operations, c'est la difference entre quelques centaines de kilo-octets
 * et une saturation memoire.</p>
 */
public interface TransactionFact {

    Long getId();

    Long getClientId();

    BigDecimal getAmount();

    LocalDateTime getTransactionDate();

    Long getBeneficiaryId();

    String getBeneficiaryName();

    String getCountry();
}