package com.copilote.antifraud.backend.investigation.repository;

import com.copilote.antifraud.backend.investigation.entity.InvestigationCase;
import com.copilote.antifraud.backend.investigation.enums.InvestigationStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Acces aux dossiers d'investigation. */
public interface InvestigationCaseRepository extends JpaRepository<InvestigationCase, Long> {

    /**
     * Dossier vivant d'un client, s'il en existe un : le point d'entree de la
     * correlation.
     *
     * <p>{@code Optional} et non {@code List} parce que l'index unique partiel
     * {@code uq_investigation_case_open_client} garantit qu'il y en a au plus
     * un. Si cette methode levait un jour
     * {@code IncorrectResultSizeDataAccessException}, cela signifierait que
     * l'index a ete perdu — a traiter comme une anomalie de schema, pas comme
     * un cas metier a rattraper dans le code.</p>
     */
    Optional<InvestigationCase> findByClientIdAndStatusIn(
            Long clientId, Collection<InvestigationStatus> statuses);

    Optional<InvestigationCase> findByReference(String reference);

    /**
     * File de travail : les dossiers vivants, l'activite la plus grave d'abord.
     *
     * <p>Le tri porte sur {@code maxRiskScore} et non sur {@code priority} :
     * {@code priority} est stockee en {@code VARCHAR}, donc un tri decroissant
     * dessus serait alphabetique (URGENT, MEDIUM, LOW, HIGH) et enterrerait les
     * dossiers HIGH. La priorite n'etant qu'une etiquette derivee du score,
     * trier sur l'entier donne le bon ordre. Sert l'index partiel
     * {@code idx_investigation_case_queue}.</p>
     */
    List<InvestigationCase> findByStatusInOrderByMaxRiskScoreDescLastAlertAtDesc(
            Collection<InvestigationStatus> statuses, Pageable pageable);

    /** Tous statuts confondus, pour la vue d'archive. */
    List<InvestigationCase> findByClientIdOrderByOpenedAtDesc(Long clientId);

    /** Ce qui attend un analyste nomme. */
    List<InvestigationCase> findByAssignedToAndStatusInOrderByMaxRiskScoreDesc(
            String assignedTo, Collection<InvestigationStatus> statuses);

    long countByStatus(InvestigationStatus status);

    /**
     * Prochaine reference metier.
     *
     * <p>Sequence dediee et non {@code COUNT(*) + 1} : deux ouvertures
     * simultanees liraient le meme compteur et produiraient la meme reference,
     * que la contrainte unique rejetterait. {@code nextval} est atomique et ne
     * rejoue jamais une valeur, meme apres {@code ROLLBACK} — d'ou des trous
     * possibles dans la numerotation, ce qui est sans consequence pour une
     * reference d'affichage.</p>
     */
    @Query(value = "SELECT nextval('investigation_case_ref_seq')", nativeQuery = true)
    Long nextReferenceSequence();

    /**
     * Verrou pessimiste sur le dossier vivant d'un client.
     *
     * <p>Utilise par l'ouverture automatique : sans lui, deux alertes traitees
     * en parallele liraient toutes deux « aucun dossier vivant » et tenteraient
     * deux INSERT. L'index unique partiel en rejetterait un, mais avec une
     * {@code DataIntegrityViolationException} donc un 500 dans le listener.
     * {@code FOR UPDATE} serialise proprement les deux appels.</p>
     *
     * <p>{@code FOR UPDATE} ne verrouille que des lignes EXISTANTES : il ne
     * protege donc pas la toute premiere ouverture, ou aucune ligne n'est
     * encore la. Ce cas residuel reste couvert par l'index unique, et le
     * service le rattrape explicitement.</p>
     */
    @Query(value = """
            SELECT * FROM investigation_case
            WHERE client_id = :clientId
              AND status IN ('OPEN', 'IN_REVIEW', 'ESCALATED')
            FOR UPDATE
            """, nativeQuery = true)
    Optional<InvestigationCase> lockLiveCaseByClient(@Param("clientId") Long clientId);
}
