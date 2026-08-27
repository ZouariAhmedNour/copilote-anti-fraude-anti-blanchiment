package com.copilote.antifraud.backend.risk.entity;

import com.copilote.antifraud.backend.risk.enums.RiskRuleType;
import com.copilote.antifraud.backend.risk.enums.RiskSeverity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * One priced anomaly inside an assessment: which rule fired, how many points it
 * added, and the evidence that triggered it.
 *
 * <p>This is what makes the score explainable and auditable (report sections 6
 * and 12): a score of 93 is never a bare number, it is the sum of rows the
 * analyst can read one by one.</p>
 *
 * <p>{@code ruleId} is a plain identifier, not an association: a rule may later
 * be deleted or retuned, and the factor must keep telling what was applied at
 * evaluation time. The weight actually used is recorded in {@code evidence}.</p>
 */
@Entity
@Table(
        name = "risk_factor",
        indexes = {
                @Index(name = "idx_risk_factor_assessment", columnList = "assessment_id"),
                @Index(name = "idx_risk_factor_type", columnList = "type")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RiskFactor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Assessment this factor explains. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assessment_id", nullable = false)
    private RiskAssessment assessment;

    /** Rule that produced the factor; null if the rule was deleted since. */
    @Column(name = "rule_id")
    private Long ruleId;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "type", length = 30, nullable = false)
    private RiskRuleType type;

    /** Readable explanation, reused as-is by the UI and the LLM prompt. */
    @NotNull
    @Size(max = 500)
    @Column(name = "description", length = 500, nullable = false)
    private String description;

    /** Contribution to the total score, after the severity multiplier. */
    @NotNull
    @Column(name = "points", nullable = false)
    private Integer points;

    /** Raw {@code key=value;} proof kept for audit and LLM explanation. */
    @Size(max = 1000)
    @Column(name = "evidence", length = 1000)
    private String evidence;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "severity", length = 20, nullable = false)
    private RiskSeverity severity;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
