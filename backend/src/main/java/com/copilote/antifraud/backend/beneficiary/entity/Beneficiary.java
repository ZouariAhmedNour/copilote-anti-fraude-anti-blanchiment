package com.copilote.antifraud.backend.beneficiary.entity;

import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryStatus;
import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryType;
import com.copilote.antifraud.backend.client.models.Client;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "beneficiary", uniqueConstraints = @UniqueConstraint(name = "uq_beneficiary_owner_rib", columnNames = {"owner_id", "rib"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Beneficiary {

    public static final int USUAL_USAGE_THRESHOLD = 3;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Owner client is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false, updatable = false)
    private Client owner;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "linked_client_id")
    private Client linkedClient;

    @NotBlank(message = "RIB is required")
    @Size(max = 20, message = "RIB must not exceed 20 characters")
    @Column(name = "rib", nullable = false, length = 20)
    private String rib;

    @NotBlank(message = "Full name is required")
    @Size(max = 150)
    @Column(name = "full_name", nullable = false, length = 150)
    private String fullName;

    @NotBlank(message = "Country is required")
    @Size(max = 100)
    @Column(name = "country", nullable = false, length = 100)
    private String country;

    @Size(max = 150)
    @Column(name = "bank_name", length = 150)
    private String bankName;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = 20)
    private BeneficiaryType type;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private BeneficiaryStatus status;

    @Column(name = "usage_count", nullable = false)
    private Integer usageCount;

    @Column(name = "usual", nullable = false)
    private Boolean usual;

    @Column(name = "first_used_at")
    private LocalDateTime firstUsedAt;

    @Column(name = "last_used_at")
    private LocalDateTime lastUsedAt;

    @Column(name = "creation_date", nullable = false, updatable = false)
    private LocalDate creationDate;

    @PrePersist
    protected void onCreate() {
        this.creationDate = LocalDate.now();
        if (this.status == null) {
            this.status = BeneficiaryStatus.ACTIVE;
        }
        if (this.usageCount == null) {
            this.usageCount = 0;
        }
        if (this.usual == null) {
            this.usual = false;
        }
    }

    public void registerSuccessfulUsage() {
        LocalDateTime now = LocalDateTime.now();
        this.usageCount = this.usageCount + 1;
        if (this.firstUsedAt == null) {
            this.firstUsedAt = now;
        }
        this.lastUsedAt = now;
        this.usual = this.usageCount >= USUAL_USAGE_THRESHOLD;
    }

    public boolean isBrandNew() {
        return this.usageCount == null || this.usageCount == 0;
    }
}
