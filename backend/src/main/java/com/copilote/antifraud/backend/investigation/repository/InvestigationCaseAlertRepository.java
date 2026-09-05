package com.copilote.antifraud.backend.investigation.repository;

import com.copilote.antifraud.backend.investigation.entity.InvestigationCaseAlert;
import com.copilote.antifraud.backend.investigation.repository.projection.CaseAlertAggregate;
import com.copilote.antifraud.backend.investigation.repository.projection.CaseAlertDetail;
import com.copilote.antifraud.backend.investigation.repository.projection.VerdictCount;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/** Acces aux alertes rattachees aux dossiers. */
public interface InvestigationCaseAlertRepository extends JpaRepository<InvestigationCaseAlert, Long> {

    List<InvestigationCaseAlert> findByCaseIdOrderByRiskScoreDescIdAsc(Long caseId);

    /**
     * Les N alertes les plus graves d'un dossier.
     *
     * <p>C'est ce que consomme le copilote. Un dossier peut accumuler des
     * centaines d'alertes ; envoyer tout au modele exploserait la fenetre de
     * contexte et le cout, pour un gain nul — l'analyste veut comprendre le
     * coeur du dossier, pas lire un journal.</p>
     */
    List<InvestigationCaseAlert> findByCaseIdOrderByRiskScoreDesc(Long caseId, Pageable pageable);

    /**
     * Rattachement existant d'une transaction.
     *
     * <p>Le garde-fou d'idempotence : {@code uq_investigation_case_alert_transaction}
     * interdit qu'une transaction soit rattachee deux fois, et cette lecture
     * permet au listener de rafraichir la ligne au lieu de tomber sur une
     * violation de contrainte.</p>
     */
    Optional<InvestigationCaseAlert> findByTransactionId(Long transactionId);

    boolean existsByTransactionId(Long transactionId);

    long countByCaseId(Long caseId);

    /**
     * Une alerte du dossier porte-t-elle cette transaction ?
     *
     * <p>Point de controle central de la securite du copilote : tout outil qui
     * recoit un {@code transactionId} propose par le MODELE doit verifier ici
     * qu'il appartient bien au dossier en cours. Sans cette verification, une
     * injection de prompt glissee dans le champ {@code motif} d'une transaction
     * pourrait faire lire au modele les operations d'un autre client.</p>
     */
    boolean existsByCaseIdAndTransactionId(Long caseId, Long transactionId);

    /**
     * Recalcul complet des compteurs d'un dossier, en une requete.
     *
     * <p>La jointure {@code join Transaction t on t.id = a.transactionId} est
     * une jointure HQL ad hoc entre deux entites non associees : l'entite de
     * liaison ne porte volontairement pas de {@code @ManyToOne Transaction},
     * mais le montant, lui, ne vit que sur la transaction.</p>
     *
     * <p>Les bornes d'activite sont prises sur {@code t.transactionDate} et non
     * sur {@code a.linkedAt} : un screening en lot rattacherait cinquante
     * alertes a la meme seconde, et des dates de rattachement identiques ne
     * diraient rien. Les dates de transaction portent le signal reel.</p>
     */
    @Query("""
            select count(a)                as alertCount,
                   coalesce(max(a.riskScore), 0) as maxRiskScore,
                   coalesce(sum(t.amount), 0)    as totalAmount,
                   min(t.transactionDate)   as firstActivityAt,
                   max(t.transactionDate)   as lastActivityAt
            from InvestigationCaseAlert a
            join com.copilote.antifraud.backend.transaction.entity.Transaction t
                 on t.id = a.transactionId
            where a.caseId = :caseId
            """)
    CaseAlertAggregate aggregateByCaseId(@Param("caseId") Long caseId);

    /** Repartition des verdicts d'un dossier. */
    @Query("""
            select a.verdict as verdict, count(a) as total
            from InvestigationCaseAlert a
            where a.caseId = :caseId
            group by a.verdict
            """)
    List<VerdictCount> countVerdictsByCaseId(@Param("caseId") Long caseId);

    /**
     * Niveau de risque le plus grave du dossier, en valeur d'enumeration.
     *
     * <p>Requete separee du reste de l'agregat : {@code max()} sur un
     * {@code @Enumerated(EnumType.STRING)} donnerait le maximum ALPHABETIQUE,
     * soit {@code NORMAL} devant {@code HIGH} et {@code CRITICAL}. On trie donc
     * par le score, qui est l'entier dont le niveau derive, et on prend le
     * premier.</p>
     */
    @Query("""
            select a.riskLevel
            from InvestigationCaseAlert a
            where a.caseId = :caseId
            order by a.riskScore desc
            """)
    List<com.copilote.antifraud.backend.risk.enums.RiskLevel> findLevelsByScoreDesc(
            @Param("caseId") Long caseId, Pageable pageable);

    /**
     * Toutes les alertes d'un dossier, jointes a leur transaction et a leur
     * beneficiaire, en UNE requete.
     *
     * <p>{@code join Transaction t on t.id = a.transactionId} est une jointure
     * HQL ad hoc entre deux entites non associees : l'entite de liaison ne porte
     * volontairement pas de {@code @ManyToOne Transaction}. En revanche
     * {@code join t.beneficiary b} est une jointure d'association classique,
     * puisque {@code Transaction} possede bien la sienne.</p>
     *
     * <p>Tri identique a celui de la vue de liste : le plus grave d'abord, puis
     * par id pour que deux alertes de meme score gardent un ordre stable d'un
     * appel a l'autre.</p>
     */
    @Query("""
            select a.id                as linkId,
                   a.alertId           as alertId,
                   a.transactionId     as transactionId,
                   a.riskScore         as riskScore,
                   a.riskLevel         as riskLevel,
                   a.alertReason       as alertReason,
                   a.verdict           as verdict,
                   a.verdictNote       as verdictNote,
                   a.verdictBy         as verdictBy,
                   a.verdictAt         as verdictAt,
                   a.linkedAt          as linkedAt,
                   t.reference         as transactionReference,
                   t.amount            as amount,
                   t.currency          as currency,
                   t.transactionDate   as transactionDate,
                   t.motif             as motif,
                   t.newBeneficiary    as newBeneficiary,
                   t.newCountry        as newCountry,
                   b.id                as beneficiaryId,
                   b.fullName          as beneficiaryName,
                   b.country           as beneficiaryCountry
            from InvestigationCaseAlert a
            join com.copilote.antifraud.backend.transaction.entity.Transaction t
                 on t.id = a.transactionId
            join t.beneficiary b
            where a.caseId = :caseId
            order by a.riskScore desc, a.id asc
            """)
    List<CaseAlertDetail> findDetailsByCaseId(@Param("caseId") Long caseId);
}


