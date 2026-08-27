package com.copilote.antifraud.backend.behavior.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * A beneficiary used by a client during the profile window.
 *
 * <p>We store the beneficiary id plus a denormalized display name for
 * explainability. There is deliberately no JPA relation / DB foreign key to the
 * {@code beneficiary} table so the two modules stay decoupled and deleting a
 * beneficiary cannot break the snapshot.</p>
 */
@Entity
@Table(
        name = "behavior_profile_beneficiary",
        uniqueConstraints = @UniqueConstraint(name = "uq_bpb_profile_beneficiary", columnNames = {"profile_id", "beneficiary_id"}),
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

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profile_id", nullable = false)
    private ClientBehaviorProfile profile;

    @Column(name = "beneficiary_id", nullable = false)
    private Long beneficiaryId;

    @Column(name = "beneficiary_name", length = 150)
    private String beneficiaryName;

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