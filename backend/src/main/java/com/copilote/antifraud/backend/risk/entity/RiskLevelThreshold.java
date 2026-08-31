package com.copilote.antifraud.backend.risk.entity;

import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Score range mapped to a {@link RiskLevel}, editable by the administrator
 * (report section 8: "configurer les seuils de classification du Risk Score").
 *
 * <p>Bounds are inclusive on both ends, e.g. NORMAL = [0, 30].</p>
 */
@Entity
@Table(
        name = "risk_level_threshold",
        uniqueConstraints = @UniqueConstraint(name = "uq_risk_threshold_level", columnNames = "level")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RiskLevelThreshold {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "level", length = 20, nullable = false, unique = true)
    private RiskLevel level;

    /** Inclusive lower bound of the range. */
    @NotNull
    @Min(0)
    @Max(100)
    @Column(name = "min_score", nullable = false)
    private Integer minScore;

    /** Inclusive upper bound of the range. */
    @NotNull
    @Min(0)
    @Max(100)
    @Column(name = "max_score", nullable = false)
    private Integer maxScore;

    @NotNull
    @Column(name = "alert_trigger", nullable = false)
    private Boolean alertTrigger;


    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    /** True when {@code score} falls inside this inclusive range. */
    public boolean contains(int score) {
        return score >= minScore && score <= maxScore;
    }
}