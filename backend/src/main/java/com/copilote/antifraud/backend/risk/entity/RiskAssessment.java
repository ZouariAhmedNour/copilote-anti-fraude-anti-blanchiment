package com.copilote.antifraud.backend.risk.entity;

import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Persisted result of scoring one transaction: the {@code RiskScore} of the
 * report's recommended tree (section 13).
 *
 * <p><b>Idempotence</b> (report section 17: "eviter les doublons"): the unique
 * constraint on {@code transaction_id} guarantees one assessment per
 * transaction. Re-evaluating a transaction updates this row and replaces its
 * factors instead of creating a second record, so the same transaction and the
 * same rules always yield the same stored outcome (section 12,
 * reproducibility).</p>
 *
 * <p>{@code transactionId} and {@code clientId} are plain identifiers rather
 * than JPA associations: the risk module stays readable on its own and an
 * assessment survives as an audit trail. Referential integrity is enforced by
 * the foreign key declared in the migration.</p>
 */
@Entity
@Table(
        name = "risk_assessment",
        uniqueConstraints = @UniqueConstraint(name = "uq_risk_assessment_transaction", columnNames = "transaction_id"),
        indexes = {
                @Index(name = "idx_risk_assessment_client", columnList = "client_id"),
                @Index(name = "idx_risk_assessment_level", columnList = "risk_level")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RiskAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Scored transaction; unique, which is what makes evaluation idempotent. */
    @NotNull
    @Column(name = "transaction_id", nullable = false, unique = true)
    private Long transactionId;

    /** Owner of the source account, denormalized to query a client's history. */
    @NotNull
    @Column(name = "client_id", nullable = false)
    private Long clientId;

    /** Points contributed by the BASE_SCORE rule, kept separately for audit. */
    @NotNull
    @Column(name = "base_score", nullable = false)
    private Integer baseScore;

    /** Final bounded score (0..100 by default). */
    @NotNull
    @Column(name = "total_score", nullable = false)
    private Integer totalScore;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "risk_level", length = 20, nullable = false)
    private RiskLevel riskLevel;

    /** False when the client had no behavioral profile: score is base only. */
    @NotNull
    @Column(name = "profile_available", nullable = false)
    private Boolean profileAvailable;

    /** Behavioral status at evaluation time; null when no profile existed. */
    @Enumerated(EnumType.STRING)
    @Column(name = "behavior_status", length = 30)
    private BehaviorStatus behaviorStatus;

    /** Number of factors that fired, denormalized to avoid a count query. */
    @NotNull
    @Column(name = "factor_count", nullable = false)
    private Integer factorCount;

    @Column(name = "evaluated_at", nullable = false)
    private LocalDateTime evaluatedAt;

    @PrePersist
    void onCreate() {
        if (evaluatedAt == null) {
            evaluatedAt = LocalDateTime.now();
        }
    }
}
