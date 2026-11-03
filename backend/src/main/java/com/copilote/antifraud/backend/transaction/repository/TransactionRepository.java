package com.copilote.antifraud.backend.transaction.repository;

import java.time.LocalDateTime;

import com.copilote.antifraud.backend.transaction.enums.TransactionStatus;
import com.copilote.antifraud.backend.transaction.entity.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TransactionRepository
        extends JpaRepository<Transaction, Long> {

    Optional<Transaction> findByReference(String reference);

    boolean existsByReference(String reference);


    Page<Transaction> findBySourceAccountId(
            Long accountId,
            Pageable pageable
    );


    Page<Transaction> findBySourceAccount_Client_Id(
            Long clientId,
            Pageable pageable
    );


    Page<Transaction> findByBeneficiaryId(
            Long beneficiaryId,
            Pageable pageable
    );


    boolean existsBySourceAccount_Client_IdAndBeneficiary_CountryIgnoreCaseAndStatus(
            Long clientId,
            String country,
            TransactionStatus status
    );

    Page<Transaction> findByBeneficiary_RibIgnoreCase(
            String rib,
            Pageable pageable
    );

    Page<Transaction> findBySourceAccount_Client_IdAndTransactionDateGreaterThanEqual(
            Long clientId,
            LocalDateTime since,
            Pageable pageable
    );
}