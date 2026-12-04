package com.copilote.antifraud.backend.investigation.dto.response;

import com.copilote.antifraud.backend.account.enums.AccountCurrency;
import com.copilote.antifraud.backend.investigation.enums.AlertVerdict;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Une alerte du dossier, avec le detail de sa transaction.
 *
 * <h2>Ce DTO contient des donnees nominatives, et c'est normal</h2>
 * <p>{@code beneficiaryName} part vers le navigateur de l'analyste, qui a
 * legitimement besoin de savoir qui a recu l'argent. La regle de
 * pseudonymisation ne porte pas sur l'API interne : elle porte sur ce qui sort
 * vers Groq. Les outils du copilote, eux, ne verront que
 * {@code beneficiaryId}.</p>
 *
 * <p>Le RIB est deliberement absent : l'analyste n'en a pas besoin pour
 * qualifier une alerte, et il reste accessible sur l'ecran de detail de la
 * transaction. Moins de donnees sensibles circulent, moins il y en a a
 * proteger.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CaseAlertResponseDto {

    /** Id de la LIAISON, pas de l'alerte : c'est lui qui sert a poser un verdict. */
    private Long id;

    /** Id de l'alerte du module alerte. {@code null} tant que ce module n'existe pas. */
    private Long alertId;

    private Long transactionId;
    private String transactionReference;

    private Integer riskScore;
    private RiskLevel riskLevel;
    private String riskLevelLabel;
    private String alertReason;

    private BigDecimal amount;
    private AccountCurrency currency;
    private LocalDateTime transactionDate;

    /** Motif saisi a l'emission. Texte libre : voir la note de securite du copilote. */
    private String motif;

    private Boolean newBeneficiary;
    private Boolean newCountry;

    private Long beneficiaryId;
    private String beneficiaryName;
    private String beneficiaryCountry;

    private AlertVerdict verdict;
    private String verdictLabel;
    private String verdictNote;
    private String verdictBy;
    private LocalDateTime verdictAt;

    private LocalDateTime linkedAt;
}
