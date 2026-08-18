package com.copilote.antifraud.backend.transaction.controller;

import com.copilote.antifraud.backend.transaction.dto.request.CreateTransactionRequest;
import com.copilote.antifraud.backend.transaction.dto.request.UpdateTransactionRequest;
import com.copilote.antifraud.backend.transaction.dto.response.TransactionResponse;
import com.copilote.antifraud.backend.transaction.service.TransactionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
public class TransactionController {

    private final TransactionService transactionService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN')")
    public ResponseEntity<TransactionResponse> create(@Valid @RequestBody CreateTransactionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(transactionService.create(request));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN', 'AUDITOR', 'SUPERVISOR', 'COMPLIANCE_OFFICER')")
    public ResponseEntity<TransactionResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(transactionService.getById(id));
    }

    @GetMapping("/reference/{reference}")
    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN', 'AUDITOR', 'SUPERVISOR', 'COMPLIANCE_OFFICER')")
    public ResponseEntity<TransactionResponse> getByReference(@PathVariable String reference) {
        return ResponseEntity.ok(transactionService.getByReference(reference));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN', 'AUDITOR', 'SUPERVISOR', 'COMPLIANCE_OFFICER')")
    public ResponseEntity<Page<TransactionResponse>> getAll(Pageable pageable) {
        return ResponseEntity.ok(transactionService.getAll(pageable));
    }

    @GetMapping("/client/{clientId}")
    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN', 'AUDITOR', 'SUPERVISOR', 'COMPLIANCE_OFFICER')")
    public ResponseEntity<Page<TransactionResponse>> getByClient(@PathVariable Long clientId, Pageable pageable) {
        return ResponseEntity.ok(transactionService.getByClient(clientId, pageable));
    }

    @GetMapping("/account/{accountId}")
    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN', 'AUDITOR', 'SUPERVISOR', 'COMPLIANCE_OFFICER')")
    public ResponseEntity<Page<TransactionResponse>> getByAccount(@PathVariable Long accountId, Pageable pageable) {
        return ResponseEntity.ok(transactionService.getByAccount(accountId, pageable));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('ANALYST', 'ADMIN', 'SUPERVISOR')")
    public ResponseEntity<TransactionResponse> update(@PathVariable Long id, @Valid @RequestBody UpdateTransactionRequest request) {
        return ResponseEntity.ok(transactionService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        transactionService.delete(id);
        return ResponseEntity.noContent().build();
    }
}