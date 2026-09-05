package com.copilote.antifraud.backend.investigation.entity;

import com.copilote.antifraud.backend.investigation.enums.AlertVerdict;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Rattachement d'une alerte a un dossier, avec le verdict de l'analyste.
 *
 * <h2>{@code alertId} sans cle etrangere, assume</h2>
 * <p>La table {@code alert} est developpee dans un autre lot. Poser une
 * contrainte vers une table absente ferait echouer la migration au demarrage.
 * C'est exactement le choix deja fait pour {@code risk_factor.rule_id}, qui
 * reference {@code risk_rule} sans contrainte afin que la trace survive a la
 * disparition de sa cible.</p>
 *
 * <h2>{@code transactionId} est l'ancre durable</h2>
 * <p>Le jour ou la vraie table {@code alert} arrivera, ses identifiants ne
 * seront pas ceux de {@code risk_assessment} et {@code alertId} devra etre
 * remappe. {@code transactionId}, lui, ne changera jamais : c'est par lui qu'on
 * retrouvera l'alerte correspondante. Sans cette colonne le remap serait
 * impossible et les dossiers pointeraient dans le vide.</p>
 *
 * <h2>Le verdict est porte par l'alerte, pas par le dossier</h2>
 * <p>Un dossier de cinq virements nocturnes peut conclure a une fraude sur deux
 * d'entre eux et a un faux positif sur les trois autres. Un verdict unique au
 * niveau du dossier ecraserait cette nuance, qui est precisement le travail de
 * l'analyste. C'est aussi la seule verite terrain exploitable pour mesurer la
 * qualite du moteur de scoring.</p>
 */
@Entity
@Table(
        name = "investigation_case_alert",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_investigation_case_alert_transaction", columnNames = "transaction_id"),
        indexes = {
                @Index(name = "idx_investigation_case_alert_case", columnList = "case_id"),
                @Index(name = "idx_investigation_case_alert_alert", columnList = "alert_id"),
                @Index(name = "idx_investigation_case_alert_verdict", columnList = "verdict")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InvestigationCaseAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Dossier de rattachement. Identifiant nu et non {@code @ManyToOne} : le
     * service connait toujours le dossier, et les outils du copilote lisent les
     * alertes par projection. Un proxy paresseux n'apporterait ici qu'un risque
     * de {@code LazyInitializationException}.
     */
    @NotNull
    @Column(name = "case_id", nullable = false, updatable = false)
    private Long caseId;

    /** Id de l'alerte du module alerte. Nullable, sans FK : voir le javadoc de classe. */
    @Column(name = "alert_id")
    private Long alertId;

    /** Transaction alertee : l'ancre stable du rattachement. */
    @NotNull
    @Column(name = "transaction_id", nullable = false, updatable = false)
    private Long transactionId;

    /**
     * Score et niveau figes au rattachement, non recalcules a la lecture.
     *
     * <p>Meme raison que {@code alertTriggered} sur {@code risk_assessment} : si
     * l'administrateur retarife les regles demain, le dossier doit continuer a
     * temoigner de ce qui a motive son ouverture.</p>
     */
    @NotNull
    @Column(name = "risk_score", nullable = false)
    private Integer riskScore;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "risk_level", length = 20, nullable = false)
    private RiskLevel riskLevel;

    @Size(max = 500)
    @Column(name = "alert_reason", length = 500)
    private String alertReason;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "verdict", length = 30, nullable = false)
    private AlertVerdict verdict;

    @Size(max = 1000)
    @Column(name = "verdict_note", length = 1000)
    private String verdictNote;

    @Size(max = 150)
    @Column(name = "verdict_by", length = 150)
    private String verdictBy;

    @Column(name = "verdict_at")
    private LocalDateTime verdictAt;

    @Column(name = "linked_at", nullable = false, updatable = false)
    private LocalDateTime linkedAt;

    @PrePersist
    void onCreate() {
        if (linkedAt == null) {
            linkedAt = LocalDateTime.now();
        }
        if (verdict == null) {
            verdict = AlertVerdict.PENDING;
        }
    }
}
