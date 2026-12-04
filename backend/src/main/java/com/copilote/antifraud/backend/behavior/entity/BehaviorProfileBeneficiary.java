package com.copilote.antifraud.backend.behavior.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Beneficiaire observe dans la baseline d'un client.
 *
 * <p>Volontairement sans cle etrangere vers {@code beneficiary} : la
 * suppression d'un beneficiaire ne doit pas casser le snapshot comportemental,
 * d'ou le libelle denormalise {@code beneficiaryName}.</p>
 *
 * <p>Comme pour les pays, {@code usual} exige un etalement sur plusieurs jours
 * distincts : c'est ce qui empeche une serie de virements rapproches vers un
 * destinataire inconnu de se declarer habituelle.</p>
 */
@Entity
@Table(
        name = "behavior_profile_beneficiary",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_bpb_profile_beneficiary",
                columnNames = {"profile_id", "beneficiary_id"}
        ),
        indexes = @Index(name = "idx_bpb_profile", columnList = "profile_id")
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BehaviorProfileBeneficiary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "profile_id", nullable = false)
    private ClientBehaviorProfile profile;

    @Column(name = "beneficiary_id", nullable = false)
    private Long beneficiaryId;

    @Column(name = "beneficiary_name", length = 150)
    private String beneficiaryName;

    @Column(name = "occurrence_count", nullable = false)
    private Integer occurrenceCount;

    /** Jours calendaires distincts pendant lesquels ce beneficiaire a ete paye. */
    @Column(name = "distinct_days", nullable = false)
    private Integer distinctDays;

    @Column(name = "share", nullable = false, precision = 5, scale = 4)
    private BigDecimal share;

    /** Volume cumule verse a ce beneficiaire sur la baseline. */
    @Column(name = "total_amount", precision = 19, scale = 2)
    private BigDecimal totalAmount;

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
        if (totalAmount == null) {
            totalAmount = BigDecimal.ZERO;
        }
        if (usual == null) {
            usual = Boolean.FALSE;
        }
    }
}