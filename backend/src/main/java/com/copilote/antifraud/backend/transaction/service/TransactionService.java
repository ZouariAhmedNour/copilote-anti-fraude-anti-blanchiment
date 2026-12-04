package com.copilote.antifraud.backend.transaction.service;

import com.copilote.antifraud.backend.transaction.dto.request.TransactionRequestDto;
import com.copilote.antifraud.backend.transaction.dto.response.TransactionResponseDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface TransactionService {

    TransactionResponseDto createTransaction(
            TransactionRequestDto requestDto
    );

    TransactionResponseDto getTransactionById(
            Long id
    );

    TransactionResponseDto getTransactionByReference(
            String reference
    );

    Page<TransactionResponseDto> getAllTransactions(
            Pageable pageable
    );

    Page<TransactionResponseDto> getTransactionsByAccount(
            Long accountId,
            Pageable pageable
    );

    Page<TransactionResponseDto> getTransactionsByClient(
            Long clientId,
            Pageable pageable
    );

    Page<TransactionResponseDto> getTransactionsByBeneficiary(
            Long beneficiaryId,
            Pageable pageable
    );

    void deleteTransaction(Long id);

    void assertAccountOwnedBy(Long accountId, java.util.UUID keycloakUserId);

    Page<TransactionResponseDto> getTransactionsReceivedByAccount(
            Long accountId,
            Pageable pageable
    );


}