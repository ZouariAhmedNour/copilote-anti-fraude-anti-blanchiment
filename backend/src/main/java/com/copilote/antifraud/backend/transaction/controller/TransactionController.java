package com.copilote.antifraud.backend.transaction.controller;

import com.copilote.antifraud.backend.auth.security.CurrentUser;
import com.copilote.antifraud.backend.transaction.dto.request.TransactionRequestDto;
import com.copilote.antifraud.backend.transaction.dto.response.TransactionResponseDto;
import com.copilote.antifraud.backend.transaction.service.TransactionService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/transactions")
@RequiredArgsConstructor
public class TransactionController {


    private final TransactionService transactionService;


    // ============================================================
    // CREATE
    // ============================================================

    @PostMapping
    @PreAuthorize("hasAnyRole('CLIENT','ANALYST', 'ADMIN')")
    public ResponseEntity<TransactionResponseDto> create(
            @Valid @RequestBody TransactionRequestDto request,
            @AuthenticationPrincipal Jwt jwt
    ) {

        CurrentUser me = CurrentUser.from(jwt);

        // Un CLIENT ne peut débiter que ses propres comptes.
        // Les rôles internes gardent la main sur n'importe quel compte.
        boolean privileged =
                me.roles().contains("ANALYST")
                        || me.roles().contains("ADMIN");

        if (!privileged) {
            transactionService.assertAccountOwnedBy(
                    request.getSourceAccountId(),
                    me.keycloakUserId()
            );
        }

        TransactionResponseDto response =
                transactionService.createTransaction(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }


    // ============================================================
    // GET BY ID
    // ============================================================

    @GetMapping("/{id}")
    @PreAuthorize(
            "hasAnyRole(" +
                    "'ANALYST'," +
                    "'ADMIN'," +
                    "'AUDITOR'," +
                    "'SUPERVISOR'," +
                    "'COMPLIANCE_OFFICER'" +
                    ")"
    )
    public ResponseEntity<TransactionResponseDto> getById(
            @PathVariable Long id
    ) {

        return ResponseEntity.ok(
                transactionService
                        .getTransactionById(id)
        );
    }


    // ============================================================
    // GET BY REFERENCE
    // ============================================================

    @GetMapping("/reference/{reference}")
    @PreAuthorize(
            "hasAnyRole(" +
                    "'ANALYST'," +
                    "'ADMIN'," +
                    "'AUDITOR'," +
                    "'SUPERVISOR'," +
                    "'COMPLIANCE_OFFICER'" +
                    ")"
    )
    public ResponseEntity<TransactionResponseDto> getByReference(
            @PathVariable String reference
    ) {

        return ResponseEntity.ok(
                transactionService
                        .getTransactionByReference(reference)
        );
    }


    // ============================================================
    // GET ALL
    // ============================================================

    @GetMapping
    @PreAuthorize(
            "hasAnyRole(" +
                    "'ANALYST'," +
                    "'ADMIN'," +
                    "'AUDITOR'," +
                    "'SUPERVISOR'," +
                    "'COMPLIANCE_OFFICER'" +
                    ")"
    )
    public ResponseEntity<Page<TransactionResponseDto>> getAll(
            Pageable pageable
    ) {

        return ResponseEntity.ok(
                transactionService
                        .getAllTransactions(pageable)
        );
    }


    // ============================================================
    // GET BY CLIENT
    // ============================================================

    @GetMapping("/client/{clientId}")
    @PreAuthorize(
            "hasAnyRole(" +
                    "'ANALYST'," +
                    "'ADMIN'," +
                    "'AUDITOR'," +
                    "'SUPERVISOR'," +
                    "'COMPLIANCE_OFFICER'" +
                    ")"
    )
    public ResponseEntity<Page<TransactionResponseDto>> getByClient(
            @PathVariable Long clientId,
            Pageable pageable
    ) {

        return ResponseEntity.ok(
                transactionService
                        .getTransactionsByClient(
                                clientId,
                                pageable
                        )
        );
    }


    // ============================================================
    // GET BY ACCOUNT
    // ============================================================

    @GetMapping("/account/{accountId}")
    @PreAuthorize(
            "hasAnyRole(" +
                    "'CLIENT'," +
                    "'ANALYST'," +
                    "'ADMIN'," +
                    "'AUDITOR'," +
                    "'SUPERVISOR'," +
                    "'COMPLIANCE_OFFICER'" +
                    ")"
    )
    public ResponseEntity<Page<TransactionResponseDto>> getByAccount(
            @PathVariable Long accountId,
            Pageable pageable
    ) {

        return ResponseEntity.ok(
                transactionService
                        .getTransactionsByAccount(
                                accountId,
                                pageable
                        )
        );
    }


    // ============================================================
    // GET BY BENEFICIARY
    // ============================================================

    @GetMapping("/beneficiary/{beneficiaryId}")
    @PreAuthorize(
            "hasAnyRole(" +
                    "'ANALYST'," +
                    "'ADMIN'," +
                    "'AUDITOR'," +
                    "'SUPERVISOR'," +
                    "'COMPLIANCE_OFFICER'" +
                    ")"
    )
    public ResponseEntity<Page<TransactionResponseDto>> getByBeneficiary(
            @PathVariable Long beneficiaryId,
            Pageable pageable
    ) {

        return ResponseEntity.ok(
                transactionService
                        .getTransactionsByBeneficiary(
                                beneficiaryId,
                                pageable
                        )
        );
    }




    // ============================================================
    // DELETE
    // ============================================================

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(
            @PathVariable Long id
    ) {

        transactionService.deleteTransaction(id);

        return ResponseEntity
                .noContent()
                .build();
    }

    @GetMapping("/account/{accountId}/received")
    @PreAuthorize("hasAnyRole('CLIENT', 'ANALYST', 'ADMIN')")
    public ResponseEntity<Page<TransactionResponseDto>> getReceivedByAccount(
            @PathVariable Long accountId,
            Pageable pageable
    ) {

        return ResponseEntity.ok(
                transactionService
                        .getTransactionsReceivedByAccount(
                                accountId,
                                pageable
                        )
        );
    }
}