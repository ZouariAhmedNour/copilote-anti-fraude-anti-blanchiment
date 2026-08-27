package com.copilote.antifraud.backend.behavior.entity;

import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import com.copilote.antifraud.backend.client.models.Client;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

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

    /** Owner of this profile. Lazy: we rarely need the full client graph. */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "client_id", nullable = false, unique = true)
    private Client client;

    // --- Amount statistics (over the window) ---
    @Column(name = "average_amount", precision = 15, scale = 2)
    private BigDecimal averageAmount;

    @Column(name = "median_amount", precision = 15, scale = 2)
    private BigDecimal medianAmount;

    @Column(name = "standard_deviation", precision = 15, scale = 2)
    private BigDecimal standardDeviation;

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

    // --- Rhythm / frequency ---
    @Column(name = "transaction_count", nullable = false)
    private Integer transactionCount;

    @Column(name = "transaction_count_month", precision = 10, scale = 2)
    private BigDecimal transactionCountMonth;

    @Column(name = "avg_interval_hours", precision = 12, scale = 2)
    private BigDecimal avgIntervalHours;

    @Column(name = "max_daily_count")
    private Integer maxDailyCount;

    // --- Window metadata ---
    @Column(name = "window_days", nullable = false)
    private Integer windowDays;

    @Column(name = "window_start")
    private LocalDateTime windowStart;

    @Column(name = "window_end")
    private LocalDateTime windowEnd;

    @Column(name = "sample_size", nullable = false)
    private Integer sampleSize;

    @Enumerated(EnumType.STRING)
    @Column(name = "behavior_status", length = 30, nullable = false)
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
            sampleSize = 0;
        }
        if (behaviorStatus == null) {
            behaviorStatus = BehaviorStatus.INSUFFICIENT_DATA;
        }
    }
}
