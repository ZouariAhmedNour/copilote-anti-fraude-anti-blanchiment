package com.copilote.antifraud.backend.transaction.dto.request;

import com.copilote.antifraud.backend.transaction.enums.Channel;
import com.copilote.antifraud.backend.transaction.enums.TransactionType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Request used to create a new financial transaction")
public class CreateTransactionRequest {

    @NotNull(message = "Le type de transaction est obligatoire")
    @Schema(
            description = "Type of the transaction",
            example = "TRANSFER",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private TransactionType type;

    @NotNull(message = "Le montant est obligatoire")
    @DecimalMin(value = "0.01", message = "Le montant doit être positif")
    @Schema(
            description = "Transaction amount",
            example = "1500.50",
            minimum = "0.01",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private BigDecimal amount;

    @NotBlank(message = "La devise est obligatoire")
    @Size(min = 3, max = 3, message = "La devise doit être un code ISO 4217 (ex: EUR, TND)")
    @Schema(
            description = "ISO 4217 currency code",
            example = "TND",
            minLength = 3,
            maxLength = 3,
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private String currency;

    @Size(max = 1000)
    @Schema(
            description = "Optional description of the transaction",
            example = "Payment for invoice INV-2026-001",
            maxLength = 1000
    )
    private String description;

    @NotNull(message = "Le canal est obligatoire")
    @Schema(
            description = "Channel through which the transaction was initiated",
            example = "ONLINE",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private Channel channel;

    @NotNull(message = "Le compte source est obligatoire")
    @Schema(
            description = "ID of the source account from which the money is debited",
            example = "101",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private Long sourceAccountId;

    @Schema(
            description = "ID of the destination account receiving the money",
            example = "202"
    )
    private Long destinationAccountId;

    @Schema(
            description = "ID of the beneficiary associated with the transaction",
            example = "45"
    )
    private Long beneficiaryId;

    @NotNull(message = "Le client est obligatoire")
    @Schema(
            description = "ID of the client who initiated the transaction",
            example = "12",
            requiredMode = Schema.RequiredMode.REQUIRED
    )
    private Long clientId;
}