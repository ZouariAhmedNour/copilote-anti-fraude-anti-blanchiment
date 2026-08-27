package com.copilote.antifraud.backend.behavior.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;


/**
 * A destination country observed for a client during the profile window, with
 * how often it occurred and whether it qualifies as "usual".
 */
@Entity
@Table(
        name = "behavior_profile_country",
        uniqueConstraints = @UniqueConstraint(name = "uq_bpc_profile_country", columnNames = {"profile_id", "country"}),
        indexes = @Index(name = "idx_bpc_profile", columnList = "profile_id")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BehaviorProfileCountry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profile_id", nullable = false)
    private ClientBehaviorProfile profile;

    @Column(name = "country", length = 100, nullable = false)
    private String country;

    @Column(name = "occurrence_count", nullable = false)
    private Integer occurrenceCount;

    /** Fraction of the window volume attributed to this country (0..1). */
    @Column(name = "share", precision = 5, scale = 4, nullable = false)
    private BigDecimal share;

    @Column(name = "first_seen")
    private LocalDateTime firstSeen;

    @Column(name = "last_seen")
    private LocalDateTime lastSeen;

    /** True when the occurrence threshold is met (habitual, not merely present). */
    @Column(name = "usual", nullable = false)
    private Boolean usual;
}