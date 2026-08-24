package com.copilote.antifraud.backend.transaction.dto.response;

import com.copilote.antifraud.backend.account.enums.AccountCurrency;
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
@Schema(description = "Transaction returned by the API")
public class TransactionResponseDto {

    private Long id;

    private String reference;

    private Long sourceAccountId;

    private String sourceAccountNumber;

    private Long beneficiaryId;

    private String beneficiaryRib;

    private String beneficiaryFullName;

    private String beneficiaryCountry;

    private String swiftCode;

    private BigDecimal amount;

    private AccountCurrency currency;

    private String motif;

    private TransactionType type;

    private TransactionStatus status;

    private Boolean newBeneficiary;

    private Boolean newCountry;

    private LocalDateTime transactionDate;

    private LocalDateTime creationDate;
}