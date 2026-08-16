package com.copilote.antifraud.backend.account.dto.responses;

import com.copilote.antifraud.backend.account.enums.AccountCurrency;
import com.copilote.antifraud.backend.account.enums.AccountStatus;
import com.copilote.antifraud.backend.account.enums.AccountType;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Account data returned by the API")
public class AccountResponseDto {

    @Schema(example = "1")
    private Long id;

    @Schema(example = "32001123456789012345")
    private String accountNumber;

    @Schema(example = "COURANT")
    private AccountType type;

    @Schema(example = "1000.00")
    private BigDecimal balance;

    @Schema(example = "TND")
    private AccountCurrency currency;

    @Schema(example = "2026-08-14")
    private LocalDate creationDate;

    @Schema(example = "ACTIVE")
    private AccountStatus status;

    @Schema(example = "1")
    private Long clientId;
}
