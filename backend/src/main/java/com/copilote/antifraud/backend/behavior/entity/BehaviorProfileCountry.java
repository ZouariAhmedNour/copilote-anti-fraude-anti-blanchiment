package com.copilote.antifraud.backend.behavior.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Pays de destination observe dans la baseline d'un client.
 *
 * <p>{@code usual} n'est pas un simple compteur : il exige des occurrences
 * <b>etalees sur plusieurs jours distincts</b>. Une rafale de virements vers
 * un meme pays dans la meme nuit produit {@code distinctDays = 1} et ne peut
 * donc pas devenir une habitude.</p>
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

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "profile_id", nullable = false)
    private ClientBehaviorProfile profile;

    @Column(name = "country", nullable = false, length = 100)
    private String country;

    @Column(name = "occurrence_count", nullable = false)
    private Integer occurrenceCount;

    /** Jours calendaires distincts pendant lesquels ce pays a ete vise. */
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