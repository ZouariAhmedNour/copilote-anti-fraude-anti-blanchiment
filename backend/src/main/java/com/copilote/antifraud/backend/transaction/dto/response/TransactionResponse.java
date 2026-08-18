package com.copilote.antifraud.backend.transaction.dto.response;

import com.copilote.antifraud.backend.transaction.enums.Channel;
import com.copilote.antifraud.backend.transaction.enums.TransactionStatus;
import com.copilote.antifraud.backend.transaction.enums.TransactionType;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Response containing detailed information about a financial transaction")
public class TransactionResponse {

    @Schema(
            description = "Unique identifier of the transaction",
            example = "123"
    )
    private Long id;

    @Schema(
            description = "Unique business reference of the transaction",
            example = "TXN-2026-000123"
    )
    private String reference;

    @Schema(
            description = "Type of the transaction",
            example = "TRANSFER"
    )
    private TransactionType type;

    @Schema(
            description = "Amount involved in the transaction",
            example = "1500.50"
    )
    private BigDecimal amount;

    @Schema(
            description = "ISO 4217 currency code",
            example = "TND"
    )
    private String currency;

    @Schema(
            description = "Date and time when the transaction was created",
            example = "2026-08-18T14:30:00"
    )
    private LocalDateTime dateTime;

    @Schema(
            description = "Description of the transaction",
            example = "Payment for invoice INV-2026-001"
    )
    private String description;

    @Schema(
            description = "Channel through which the transaction was initiated",
            example = "ONLINE"
    )
    private Channel channel;

    @Schema(
            description = "Current status of the transaction",
            example = "APPROVED"
    )
    private TransactionStatus status;

    @Schema(
            description = "Unique identifier of the source account",
            example = "101"
    )
    private Long sourceAccountId;

    @Schema(
            description = "Account number of the source account",
            example = "TN59000123456789012345"
    )
    private String sourceAccountNumber;

    @Schema(
            description = "Unique identifier of the destination account",
            example = "202"
    )
    private Long destinationAccountId;

    @Schema(
            description = "Account number of the destination account",
            example = "TN59000987654321098765"
    )
    private String destinationAccountNumber;

    @Schema(
            description = "Unique identifier of the beneficiary",
            example = "45"
    )
    private Long beneficiaryId;

    @Schema(
            description = "Full name of the beneficiary",
            example = "Achref Mounir"
    )
    private String beneficiaryName;

    @Schema(
            description = "Unique identifier of the client",
            example = "12"
    )
    private Long clientId;

    @Schema(
            description = "Full name of the client",
            example = "Selim Ben Khiria"
    )
    private String clientFullName;
}