package com.copilote.antifraud.backend.transaction.service;

import com.copilote.antifraud.backend.transaction.dto.request.CreateTransactionRequest;
import com.copilote.antifraud.backend.transaction.dto.request.UpdateTransactionRequest;
import com.copilote.antifraud.backend.transaction.dto.response.TransactionResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface TransactionService {

    TransactionResponse create(CreateTransactionRequest request);

    TransactionResponse getById(Long id);

    TransactionResponse getByReference(String reference);

    Page<TransactionResponse> getAll(Pageable pageable);

    Page<TransactionResponse> getByClient(Long clientId, Pageable pageable);

    Page<TransactionResponse> getByAccount(Long accountId, Pageable pageable);

    TransactionResponse update(Long id, UpdateTransactionRequest request);

    void delete(Long id);
}