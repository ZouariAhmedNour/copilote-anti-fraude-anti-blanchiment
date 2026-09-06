package com.copilote.antifraud.backend.investigation.repository;

import com.copilote.antifraud.backend.investigation.entity.InvestigationMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

/** Acces a la conversation avec le copilote. */
public interface InvestigationMessageRepository extends JpaRepository<InvestigationMessage, Long> {

    /** Conversation complete d'un dossier, dans l'ordre chronologique. */
    List<InvestigationMessage> findByCaseIdOrderByIdAsc(Long caseId);

    /**
     * Les N derniers messages d'un dossier, du plus recent au plus ancien.
     *
     * <p>C'est l'historique renvoye au modele, borne par configuration.
     * L'appelant doit l'INVERSER avant de le transmettre : l'API attend un
     * ordre chronologique. Trier a l'envers ici et non dans une sous-requete
     * permet de servir directement l'index {@code (case_id, id)}.</p>
     */
    List<InvestigationMessage> findByCaseIdOrderByIdDesc(Long caseId, Pageable pageable);

    /**
     * Messages rejouables au modele (USER et ASSISTANT), tries du plus recent au plus ancien.
     */
    @Query("select m from InvestigationMessage m where m.caseId = :caseId and m.role in (com.copilote.antifraud.backend.investigation.enums.MessageRole.USER, com.copilote.antifraud.backend.investigation.enums.MessageRole.ASSISTANT) order by m.id desc")
    List<InvestigationMessage> findReplayableByCaseId(@Param("caseId") Long caseId, Pageable pageable);

    /**
     * Numero du dernier echange, ou {@code null} si la conversation est vide.
     *
     * <p>{@code Integer} et non {@code int} : {@code max()} sur un ensemble vide
     * renvoie {@code NULL}, et le deballage automatique vers un {@code int}
     * leverait un {@code NullPointerException} au premier message du dossier.</p>
     */
    @Query("select max(m.turnIndex) from InvestigationMessage m where m.caseId = :caseId")
    Integer findMaxTurnIndex(@Param("caseId") Long caseId);

    long countByCaseId(Long caseId);

    /** Purge de la conversation d'un dossier, si l'analyste veut repartir a zero. */
    @org.springframework.data.jpa.repository.Modifying
    @Query("delete from InvestigationMessage m where m.caseId = :caseId")
    int deleteByCaseId(@Param("caseId") Long caseId);
}
