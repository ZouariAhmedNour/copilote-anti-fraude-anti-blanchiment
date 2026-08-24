package com.copilote.antifraud.backend.transaction.entity;

import com.copilote.antifraud.backend.account.enums.AccountCurrency;
import com.copilote.antifraud.backend.account.models.Account;
import com.copilote.antifraud.backend.beneficiary.entity.Beneficiary;
import com.copilote.antifraud.backend.transaction.enums.TransactionStatus;
import com.copilote.antifraud.backend.transaction.enums.TransactionType;
import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "bank_transaction",
        indexes = {
                @Index(name = "idx_transaction_reference", columnList = "reference"),
                @Index(name = "idx_transaction_source_account", columnList = "source_account_id"),
                @Index(name = "idx_transaction_beneficiary", columnList = "beneficiary_id"),
                @Index(name = "idx_transaction_date", columnList = "transaction_date")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    @NotBlank(message = "Reference is required")
    @Size(max = 50)
    @Column(
            name = "reference",
            nullable = false,
            unique = true,
            length = 50
    )
    private String reference;


    @NotNull(message = "Source account is required")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "source_account_id",
            nullable = false,
            updatable = false
    )
    private Account sourceAccount;


    @NotNull(message = "Beneficiary is required")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "beneficiary_id",
            nullable = false,
            updatable = false
    )
    private Beneficiary beneficiary;


    @NotNull(message = "Amount is required")
    @DecimalMin(
            value = "0.01",
            message = "Amount must be greater than zero"
    )
    @Column(
            name = "amount",
            nullable = false,
            precision = 15,
            scale = 2
    )
    private BigDecimal amount;


    @NotNull(message = "Currency is required")
    @Enumerated(EnumType.STRING)
    @Column(
            name = "currency",
            nullable = false,
            length = 10
    )
    private AccountCurrency currency;


    @Column(
            name = "swift_code",
            length = 11
    )
    private String swiftCode;


    @NotBlank(message = "Motif is required")
    @Size(max = 255)
    @Column(
            name = "motif",
            nullable = false,
            length = 255
    )
    private String motif;


    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(
            name = "type",
            nullable = false,
            length = 30
    )
    private TransactionType type;


    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 20
    )
    private TransactionStatus status;


    @NotNull
    @Column(
            name = "new_beneficiary",
            nullable = false
    )
    private Boolean newBeneficiary;


    @NotNull
    @Column(
            name = "new_country",
            nullable = false
    )
    private Boolean newCountry;


    @Column(
            name = "transaction_date",
            nullable = false,
            updatable = false
    )
    private LocalDateTime transactionDate;


    @Column(
            name = "creation_date",
            nullable = false,
            updatable = false
    )
    private LocalDateTime creationDate;


    @PrePersist
    protected void onCreate() {

        LocalDateTime now = LocalDateTime.now();

        if (transactionDate == null) {
            transactionDate = now;
        }

        if (creationDate == null) {
            creationDate = now;
        }

        if (status == null) {
            status = TransactionStatus.PENDING;
        }

        if (type == null) {
            type = TransactionType.STANDARD;
        }

        if (newBeneficiary == null) {
            newBeneficiary = false;
        }

        if (newCountry == null) {
            newCountry = false;
        }
    }
}