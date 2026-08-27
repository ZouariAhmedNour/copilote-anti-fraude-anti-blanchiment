package com.copilote.antifraud.backend.behavior.repository;

import com.copilote.antifraud.backend.transaction.entity.Transaction;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Read-only access to {@link Transaction} for the behavior module.
 *
 * <p>Kept separate from the transaction module's own repository so the behavior
 * module owns exactly the (aggregation) queries it needs, without widening the
 * transaction module's API. It extends the marker {@link Repository} interface,
 * exposing only these read methods.</p>
 *
 * <p>All history is filtered on {@link TransactionStatus#COMPLETED}: only settled
 * transactions describe real behavior. The client is reached through
 * {@code sourceAccount.client} and the country through {@code beneficiary.country},
 * matching the transaction module's mapping.</p>
 */
public interface BehaviorTransactionRepository extends Repository<Transaction, Long> {

    /**
     * All settled transactions of a client within [start, end), oldest first.
     * The beneficiary is fetched eagerly to build country/beneficiary habits
     * without triggering lazy loads per row.
     */
    @Query("""
            select t from Transaction t
            join fetch t.beneficiary b
            where t.sourceAccount.client.id = :clientId
              and t.status = :status
              and t.transactionDate >= :start
              and t.transactionDate < :end
            order by t.transactionDate asc
            """)
    List<Transaction> findClientHistory(@Param("clientId") Long clientId,
                                        @Param("status") com.copilote.antifraud.backend.transaction.enums.TransactionStatus status,
                                        @Param("start") LocalDateTime start,
                                        @Param("end") LocalDateTime end);

    /** Distinct client ids that have at least one transaction in the given status. */
    @Query("""
            select distinct t.sourceAccount.client.id from Transaction t
            where t.status = :status
            """)
    List<Long> findClientIdsWithTransactions(@Param("status") com.copilote.antifraud.backend.transaction.enums.TransactionStatus status);

    /** Single transaction with its account, client and beneficiary graph loaded. */
    @Query("""
            select t from Transaction t
            join fetch t.sourceAccount sa
            join fetch sa.client c
            join fetch t.beneficiary b
            where t.id = :id
            """)
    Optional<Transaction> findByIdWithRelations(@Param("id") Long id);

    /**
     * Count of a client's settled transactions in [start, end), excluding one id
     * (typically the transaction being analyzed, so it is not counted against
     * itself when measuring frequency / burst).
     */
    @Query("""
            select count(t) from Transaction t
            where t.sourceAccount.client.id = :clientId
              and t.status = :status
              and t.transactionDate >= :start
              and t.transactionDate < :end
              and t.id <> :excludeId
            """)
    long countInWindowExcluding(@Param("clientId") Long clientId,
                                @Param("status") com.copilote.antifraud.backend.transaction.enums.TransactionStatus status,
                                @Param("start") LocalDateTime start,
                                @Param("end") LocalDateTime end,
                                @Param("excludeId") Long excludeId);
}
