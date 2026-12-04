package com.copilote.antifraud.backend.behavior.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Creneau horaire (0..23) observe dans la baseline d'un client. */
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

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "profile_id", nullable = false)
    private ClientBehaviorProfile profile;

    @Column(name = "hour_of_day", nullable = false)
    private Integer hour;

    @Column(name = "occurrence_count", nullable = false)
    private Integer occurrenceCount;

    /** Jours calendaires distincts pendant lesquels ce creneau a ete utilise. */
    @Column(name = "distinct_days", nullable = false)
    private Integer distinctDays;

    @Column(name = "share", nullable = false, precision = 5, scale = 4)
    private BigDecimal share;

    @Column(name = "first_seen")
    private LocalDateTime firstSeen;

    @Column(name = "last_seen")
    private LocalDateTime lastSeen;

    @Column(name = "usual", nullable = false)
    private Boolean usual;

    @PrePersist
    @PreUpdate
    void onWrite() {
        if (occurrenceCount == null) {
            occurrenceCount = 0;
        }
        if (distinctDays == null) {
            distinctDays = 0;
        }
        if (share == null) {
            share = BigDecimal.ZERO;
        }
        if (usual == null) {
            usual = Boolean.FALSE;
        }
    }
}