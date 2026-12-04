package com.copilote.antifraud.backend.risk.entity;

import com.copilote.antifraud.backend.risk.enums.RiskRuleType;
import com.copilote.antifraud.backend.risk.enums.RiskSeverity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * A configurable risk factor: how many points a given kind of anomaly is worth.
 *
 * <p>Stored in database rather than hard-coded so an administrator can retune the
 * engine without a redeploy (report section 8). The engine uses at most one
 * ACTIVE rule per {@link RiskRuleType}; that invariant is enforced by the
 * service layer.</p>
 */
@Entity
@Table(
        name = "risk_rule",
        uniqueConstraints = @UniqueConstraint(name = "uq_risk_rule_name", columnNames = "name"),
        indexes = @Index(name = "idx_risk_rule_type_active", columnList = "type, active")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RiskRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Business name shown to the administrator, unique. */
    @NotBlank
    @Size(max = 100)
    @Column(name = "name", length = 100, nullable = false, unique = true)
    private String name;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "type", length = 30, nullable = false)
    private RiskRuleType type;

    /** Points added when the rule fires, before the severity multiplier. */
    @NotNull
    @Min(0)
    @Max(100)
    @Column(name = "weight", nullable = false)
    private Integer weight;

    /**
     * Free-form {@code key=value;key=value} configuration read by the scoring
     * service (multipliers, minimum severity) and/or kept as documentation of
     * the detector settings.
     */
    @Size(max = 1000)
    @Column(name = "parameters", length = 1000)
    private String parameters;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "severity", length = 20, nullable = false)
    private RiskSeverity severity;

    /** Inactive rules are ignored by the engine but kept for audit. */
    @NotNull
    @Column(name = "active", nullable = false)
    private Boolean active;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    /** Keeps the audit columns and the {@code active} default consistent. */
    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
        if (active == null) {
            active = Boolean.TRUE;
        }
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}