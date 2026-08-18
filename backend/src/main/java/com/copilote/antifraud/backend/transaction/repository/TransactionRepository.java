package com.copilote.antifraud.backend.transaction.repository;

import com.copilote.antifraud.backend.transaction.models.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    Optional<Transaction> findByReference(String reference);

    Page<Transaction> findBySourceIdOrDestinationId(Long sourceId, Long destinationId, Pageable pageable);

    Page<Transaction> findByClientId(Long clientId, Pageable pageable);

    boolean existsByReference(String reference);
}