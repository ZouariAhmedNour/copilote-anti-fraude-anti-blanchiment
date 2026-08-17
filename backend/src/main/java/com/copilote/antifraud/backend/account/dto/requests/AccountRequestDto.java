package com.copilote.antifraud.backend.account.dto.requests;


import com.copilote.antifraud.backend.account.enums.AccountCurrency;
import com.copilote.antifraud.backend.account.enums.AccountType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Request payload to create an account")
public class AccountRequestDto {

    @NotNull
    @Schema(description = "Id of the client who owns the account", example = "1")
    private Long clientId;

    @Schema(description = "Account type (optional, defaults to COURANT)", example = "COURANT")
    private AccountType type;

    @Schema(description = "Account currency (optional, defaults to TND)", example = "TND")
    private AccountCurrency currency;

    @DecimalMin(value = "0.0", message = "Initial balance must not be negative")
    @Schema(description = "Initial balance (optional, defaults to 0)", example = "1000.00")
    private BigDecimal initialBalance;
}
