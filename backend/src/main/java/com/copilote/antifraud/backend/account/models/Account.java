package com.copilote.antifraud.backend.account.models;

import com.copilote.antifraud.backend.account.enums.AccountCurrency;
import com.copilote.antifraud.backend.account.enums.AccountStatus;
import com.copilote.antifraud.backend.account.enums.AccountType;
import com.copilote.antifraud.backend.client.models.Client;
import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "account")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Account number is required")
    @Size(max = 20, message = "Account number must not exceed 20 characters")
    @Column(name = "account_number", nullable = false, unique = true, length = 20)
    private String accountNumber;

    @NotNull(message = "Account type is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = 20)
    private AccountType type;

    @NotNull(message = "Balance is required")
    @DecimalMin(value = "0.0", message = "Balance must not be negative")
    @Column(name = "balance", nullable = false, precision = 15, scale = 2)
    private BigDecimal balance;

    @NotNull(message = "Currency is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "currency", nullable = false, length = 10)
    private AccountCurrency currency;

    @Column(name = "creation_date", nullable = false, updatable = false)
    private LocalDate creationDate;

    @NotNull(message = "Status is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private AccountStatus status;

    @NotNull(message = "Client is required")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "client_id", nullable = false, updatable = false)
    private Client client;

    @PrePersist
    protected void onCreate() {
        this.creationDate = LocalDate.now();
        if (this.status == null) {
            this.status = AccountStatus.ACTIVE;
        }
        if (this.type == null) {
            this.type = AccountType.COURANT;
        }
        if (this.currency == null) {
            this.currency = AccountCurrency.TND;
        }
        if (this.balance == null) {
            this.balance = BigDecimal.ZERO;
        }
    }




}
