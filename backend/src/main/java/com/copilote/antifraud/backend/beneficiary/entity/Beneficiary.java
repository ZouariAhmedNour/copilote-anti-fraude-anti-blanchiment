package com.copilote.antifraud.backend.beneficiary.entity;

import com.copilote.antifraud.backend.account.models.Account;
import com.copilote.antifraud.backend.beneficiary.enums.BeneficiaryStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "beneficiary")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Beneficiary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Beneficiary name is required")
    @Size(max = 150)
    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Size(max = 20)
    @Column(name = "account_number", length = 20)
    private String accountNumber;

    @Size(max = 34, message = "IBAN must not exceed 34 characters")
    @Column(name = "iban", length = 34)
    private String iban;

    @Size(max = 150)
    @Column(name = "bank_name", length = 150)
    private String bankName;

    @Size(max = 100)
    @Column(name = "country", length = 100)
    private String country;

    @Size(max = 11, message = "SWIFT/BIC must be 8 or 11 characters")
    @Column(name = "swift_bic", length = 11)
    private String swiftBic;

    @NotNull(message = "Status is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private BeneficiaryStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @NotNull(message = "Account is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id", nullable = false, updatable = false)
    private Account account;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = BeneficiaryStatus.ACTIVE;
        }
    }
}