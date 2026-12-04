package com.copilote.antifraud.backend.behavior.repository;

import com.copilote.antifraud.backend.behavior.repository.projection.TransactionFact;
import com.copilote.antifraud.backend.transaction.entity.Transaction;
import com.copilote.antifraud.backend.transaction.enums.TransactionStatus;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Acces en LECTURE SEULE a l'historique transactionnel, pour le module
 * comportemental.
 *
 * <p>Etend {@link Repository} et non {@code JpaRepository} : le module
 * comportemental n'a aucune raison de pouvoir ecrire ou supprimer des
 * transactions, et l'interface marqueur garantit qu'aucun {@code save()} ou
 * {@code delete()} n'est expose par accident.</p>
 *
 * <p>Toutes les lectures passent par des projections : jamais d'entite
 * {@code Transaction} materialisee.</p>
 */
public interface BehaviorTransactionRepository extends Repository<Transaction, Long> {

    /**
     * Toutes les transactions d'un client sur {@code [start, end[}, triees par
     * date croissante.
     *
     * <p>Une seule requete couvre la baseline ET la zone recente : le service
     * decoupe ensuite en memoire. Deux requetes separees couteraient deux fois
     * le meme parcours d'index.</p>
     */
    @Query("""
            select t.id                as id,
                   sa.client.id        as clientId,
                   t.amount            as amount,
                   t.transactionDate   as transactionDate,
                   b.id                as beneficiaryId,
                   b.fullName          as beneficiaryName,
                   b.country           as country
            from Transaction t
            join t.sourceAccount sa
            join t.beneficiary b
            where sa.client.id = :clientId
              and t.status = :status
              and t.transactionDate >= :start
              and t.transactionDate < :end
            order by t.transactionDate asc
            """)
    List<TransactionFact> findFactsInWindow(@Param("clientId") Long clientId,
                                            @Param("status") TransactionStatus status,
                                            @Param("start") LocalDateTime start,
                                            @Param("end") LocalDateTime end);

    /** Une transaction precise, projetee avec son client proprietaire. */
    @Query("""
            select t.id                as id,
                   sa.client.id        as clientId,
                   t.amount            as amount,
                   t.transactionDate   as transactionDate,
                   b.id                as beneficiaryId,
                   b.fullName          as beneficiaryName,
                   b.country           as country
            from Transaction t
            join t.sourceAccount sa
            join t.beneficiary b
            where t.id = :transactionId
            """)
    Optional<TransactionFact> findFactById(@Param("transactionId") Long transactionId);

    /**
     * Horodatages des transactions du client sur {@code ]start, reference]},
     * hors transaction analysee.
     *
     * <p>Remplace les deux {@code count(*)} de l'ancienne implementation (un
     * pour la frequence sur 24 h, un pour la rafale sur 10 min) : une seule
     * requete ramene les dates, et les deux compteurs sont derives en memoire.</p>
     */
    @Query("""
            select t.transactionDate
            from Transaction t
            join t.sourceAccount sa
            where sa.client.id = :clientId
              and t.status = :status
              and t.transactionDate > :start
              and t.transactionDate <= :reference
              and t.id <> :excludedId
            order by t.transactionDate asc
            """)
    List<LocalDateTime> findDatesInWindowExcluding(@Param("clientId") Long clientId,
                                                   @Param("status") TransactionStatus status,
                                                   @Param("start") LocalDateTime start,
                                                   @Param("reference") LocalDateTime reference,
                                                   @Param("excludedId") Long excludedId);

    /**
     * Identifiants des clients ayant au moins une transaction dans la fenetre.
     *
     * <p>Borner sur la date evite de recalculer indefiniment les profils de
     * clients inactifs depuis des mois.</p>
     */
    @Query("""
            select distinct sa.client.id
            from Transaction t
            join t.sourceAccount sa
            where t.status = :status
              and t.transactionDate >= :start
            order by sa.client.id asc
            """)
    List<Long> findClientIdsWithTransactionsSince(@Param("status") TransactionStatus status,
                                                  @Param("start") LocalDateTime start);
}