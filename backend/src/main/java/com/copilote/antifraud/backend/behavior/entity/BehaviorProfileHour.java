package com.copilote.antifraud.backend.behavior.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Distribution of a client's transactions across hours of the day (0..23)
 * during the profile window.
 */
@Entity
@Table(
        name = "behavior_profile_hour",
        uniqueConstraints = @UniqueConstraint(name = "uq_bph_profile_hour", columnNames = {"profile_id", "hour_of_day"}),
        indexes = @Index(name = "idx_bph_profile", columnList = "profile_id")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BehaviorProfileHour {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profile_id", nullable = false)
    private ClientBehaviorProfile profile;

    /** Hour of day, 0..23. */
    @Column(name = "hour_of_day", nullable = false)
    private Integer hourOfDay;

    @Column(name = "occurrence_count", nullable = false)
    private Integer occurrenceCount;

    @Column(name = "share", precision = 5, scale = 4, nullable = false)
    private BigDecimal share;

    @Column(name = "first_seen")
    private LocalDateTime firstSeen;

    @Column(name = "last_seen")
    private LocalDateTime lastSeen;

    @Column(name = "usual", nullable = false)
    private Boolean usual;
}