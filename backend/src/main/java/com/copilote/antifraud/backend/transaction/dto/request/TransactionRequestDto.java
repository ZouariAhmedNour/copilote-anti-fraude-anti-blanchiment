package com.copilote.antifraud.backend.transaction.dto.request;

import com.copilote.antifraud.backend.account.enums.AccountCurrency;
import com.copilote.antifraud.backend.transaction.enums.TransactionType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Request used to create a bank transaction")
public class TransactionRequestDto {

    @NotNull(message = "Source account is required")
    @Schema(
            description = "ID of the account to debit",
            example = "1"
    )
    private Long sourceAccountId;


    @NotBlank(message = "Beneficiary RIB is required")
    @Size(max = 34, message = "Beneficiary RIB cannot exceed 34 characters")
    @Schema(
            description = "Beneficiary bank account number",
            example = "32001987654321098765"
    )
    private String beneficiaryRib;


    @NotBlank(message = "Beneficiary country is required")
    @Size(max = 100)
    @Schema(
            description = "Beneficiary country",
            example = "Tunisie"
    )
    private String beneficiaryCountry;


    @Size(max = 150)
    @Schema(
            description = "Beneficiary full name"
    )
    private String beneficiaryFullName;


    @Size(max = 150)
    @Schema(
            description = "Beneficiary bank name"
    )
    private String beneficiaryBankName;


    @Size(max = 11)
    @Schema(
            description = "SWIFT / BIC code. Required for international transactions.",
            example = "DEUTDEFF"
    )
    private String swiftCode;


    @NotNull(message = "Amount is required")
    @DecimalMin(
            value = "0.01",
            inclusive = true,
            message = "Amount must be greater than zero"
    )
    @Schema(
            description = "Transaction amount",
            example = "500.00"
    )
    private BigDecimal amount;


    @Schema(
            description = "Transaction currency. If omitted, source account currency is used.",
            example = "TND"
    )
    private AccountCurrency currency;


    @NotBlank(message = "Motif is required")
    @Size(max = 255)
    @Schema(
            description = "Transaction reason",
            example = "Paiement facture fournisseur"
    )
    private String motif;


    @Schema(
            description = "Transaction type",
            example = "STANDARD"
    )
    private TransactionType type;
}