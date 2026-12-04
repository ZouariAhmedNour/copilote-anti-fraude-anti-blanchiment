package com.copilote.antifraud.backend.investigation.repository.projection;

import com.copilote.antifraud.backend.account.enums.AccountCurrency;
import com.copilote.antifraud.backend.investigation.enums.AlertVerdict;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Une alerte du dossier jointe a sa transaction et a son beneficiaire, en une
 * seule ligne de resultat.
 *
 * <p>Existe pour eviter un N+1 franc : sans elle, l'ouverture d'un dossier de
 * trente alertes couterait une requete pour les liaisons, puis deux par
 * liaison — la transaction et son beneficiaire — soit soixante et une
 * requetes.</p>
 *
 * <p>Le RIB du beneficiaire n'est deliberement pas projete : il n'est pas
 * necessaire pour qualifier une alerte.</p>
 */
public interface CaseAlertDetail {

    Long getLinkId();

    Long getAlertId();

    Long getTransactionId();

    Integer getRiskScore();

    RiskLevel getRiskLevel();

    String getAlertReason();

    AlertVerdict getVerdict();

    String getVerdictNote();

    String getVerdictBy();

    LocalDateTime getVerdictAt();

    LocalDateTime getLinkedAt();

    String getTransactionReference();

    BigDecimal getAmount();

    AccountCurrency getCurrency();

    LocalDateTime getTransactionDate();

    String getMotif();

    Boolean getNewBeneficiary();

    Boolean getNewCountry();

    Long getBeneficiaryId();

    String getBeneficiaryName();

    String getBeneficiaryCountry();
}
