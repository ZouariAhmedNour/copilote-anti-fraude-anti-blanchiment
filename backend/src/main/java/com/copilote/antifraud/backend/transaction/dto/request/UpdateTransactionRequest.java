package com.copilote.antifraud.backend.transaction.dto.request;

import com.copilote.antifraud.backend.transaction.enums.TransactionStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Request used to update an existing transaction")
public class UpdateTransactionRequest {

    @Size(max = 1000)
    @Schema(
            description = "Updated description of the transaction",
            example = "Payment for invoice INV-2026-001",
            maxLength = 1000
    )
    private String description;

    @Schema(
            description = "New status of the transaction",
            example = "APPROVED"
    )
    private TransactionStatus status;
}