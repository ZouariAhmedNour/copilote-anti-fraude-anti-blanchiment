package com.copilote.antifraud.backend.behavior.entity;

import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import com.copilote.antifraud.backend.client.models.Client;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Snapshot materialise du comportement transactionnel d'un client.
 *
 * <p>Un enregistrement par client. Les statistiques portent exclusivement sur
 * la <b>baseline</b> {@code [baselineStart, baselineEnd[}, c'est-a-dire
 * l'historique ayant depasse le delai de maturation. Les champs
 * {@code recent*} decrivent la zone {@code [baselineEnd, windowEnd[} qui est
 * jugee contre cette baseline sans jamais y entrer.</p>
 */
@Entity
@Table(
        name = "client_behavior_profile",
        uniqueConstraints = @UniqueConstraint(name = "uq_behavior_profile_client", columnNames = "client_id"),
        indexes = @Index(name = "idx_behavior_profile_status", columnList = "behavior_status")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClientBehaviorProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "client_id", nullable = false, unique = true, updatable = false)
    private Client client;

    // ------------------------------------------------------------------
    // Statistiques de montant - calculees sur la BASELINE uniquement
    // ------------------------------------------------------------------

    @Column(name = "average_amount", precision = 15, scale = 2)
    private BigDecimal averageAmount;

    @Column(name = "median_amount", precision = 15, scale = 2)
    private BigDecimal medianAmount;

    @Column(name = "standard_deviation", precision = 15, scale = 2)
    private BigDecimal standardDeviation;

    /**
     * Median Absolute Deviation : mediane des ecarts absolus a la mediane.
     * Mesure de dispersion resistante aux valeurs extremes, base du z-score
     * robuste utilise pour detecter les anomalies de montant.
     */
    @Column(name = "mad_amount", precision = 15, scale = 2)
    private BigDecimal madAmount;

    @Column(name = "min_amount", precision = 15, scale = 2)
    private BigDecimal minAmount;

    @Column(name = "max_amount", precision = 15, scale = 2)
    private BigDecimal maxAmount;

    @Column(name = "percentile_95", precision = 15, scale = 2)
    private BigDecimal percentile95;

    @Column(name = "percentile_99", precision = 15, scale = 2)
    private BigDecimal percentile99;

    @Column(name = "total_amount", precision = 19, scale = 2)
    private BigDecimal totalAmount;

    @Column(name = "coefficient_variation", precision = 10, scale = 4)
    private BigDecimal coefficientVariation;

    // ------------------------------------------------------------------
    // Rythme - baseline
    // ------------------------------------------------------------------

    @Column(name = "transaction_count", nullable = false)
    private Integer transactionCount;

    /** Nombre moyen de transactions sur 30 jours, extrapole depuis la baseline. */
    @Column(name = "transaction_count_month", precision = 10, scale = 2)
    private BigDecimal transactionCountMonth;

    @Column(name = "avg_interval_hours", precision = 12, scale = 2)
    private BigDecimal avgIntervalHours;

    @Column(name = "max_daily_count")
    private Integer maxDailyCount;

    /** Jours calendaires distincts porteurs d'au moins une transaction dans la baseline. */
    @Column(name = "observed_days")
    private Integer observedDays;

    // ------------------------------------------------------------------
    // Diversite et repartition - baseline
    // ------------------------------------------------------------------

    @Column(name = "distinct_country_count")
    private Integer distinctCountryCount;

    @Column(name = "distinct_beneficiary_count")
    private Integer distinctBeneficiaryCount;

    /** Part des transactions de la baseline effectuees pendant la plage nocturne. */
    @Column(name = "night_share", precision = 5, scale = 4)
    private BigDecimal nightShare;

    /** Part des transactions de la baseline effectuees un samedi ou un dimanche. */
    @Column(name = "weekend_share", precision = 5, scale = 4)
    private BigDecimal weekendShare;

    // ------------------------------------------------------------------
    // Zone recente - jugee contre la baseline, jamais integree dedans
    // ------------------------------------------------------------------

    @Column(name = "recent_transaction_count")
    private Integer recentTransactionCount;

    @Column(name = "recent_average_amount", precision = 15, scale = 2)
    private BigDecimal recentAverageAmount;

    @Column(name = "recent_max_amount", precision = 15, scale = 2)
    private BigDecimal recentMaxAmount;

    /**
     * Plus fort score d'ecart (0..100) observe parmi les transactions de la
     * zone recente confrontees a cette baseline. C'est ce champ qui justifie
     * un statut {@code HIGH_RISK}.
     */
    @Column(name = "recent_max_deviation_score", precision = 6, scale = 2)
    private BigDecimal recentMaxDeviationScore;

    /** Identifiant de la transaction recente la plus deviante, pour l'audit. */
    @Column(name = "recent_top_transaction_id")
    private Long recentTopTransactionId;

    // ------------------------------------------------------------------
    // Metadonnees de fenetre
    // ------------------------------------------------------------------

    @Column(name = "window_days", nullable = false)
    private Integer windowDays;

    /** Duree de la zone recente exclue de la baseline, en jours. */
    @Column(name = "maturity_days", nullable = false)
    private Integer maturityDays;

    @Column(name = "window_start")
    private LocalDateTime windowStart;

    @Column(name = "window_end")
    private LocalDateTime windowEnd;

    /** Debut de la baseline : identique a {@link #windowStart}, conserve pour la lisibilite des exports. */
    @Column(name = "baseline_start")
    private LocalDateTime baselineStart;

    /** Borne haute EXCLUE de la baseline : {@code windowEnd - maturityDays}. */
    @Column(name = "baseline_end")
    private LocalDateTime baselineEnd;

    /** Taille de l'echantillon de baseline (= {@link #transactionCount}). */
    @Column(name = "sample_size", nullable = false)
    private Integer sampleSize;

    @Enumerated(EnumType.STRING)
    @Column(name = "behavior_status", nullable = false, length = 30)
    private BehaviorStatus behaviorStatus;

    @Column(name = "last_updated", nullable = false)
    private LocalDateTime lastUpdated;

    @PrePersist
    @PreUpdate
    void onWrite() {
        if (lastUpdated == null) {
            lastUpdated = LocalDateTime.now();
        }
        if (transactionCount == null) {
            transactionCount = 0;
        }
        if (sampleSize == null) {
            sampleSize = transactionCount;
        }
        if (recentTransactionCount == null) {
            recentTransactionCount = 0;
        }
        if (maturityDays == null) {
            maturityDays = 0;
        }
        if (behaviorStatus == null) {
            behaviorStatus = BehaviorStatus.INSUFFICIENT_DATA;
        }
    }

    /** Vrai si la baseline contient assez de transactions pour servir de reference. */
    @Transient
    public boolean isBaselineMature() {
        return behaviorStatus != null && behaviorStatus != BehaviorStatus.INSUFFICIENT_DATA;
    }
}