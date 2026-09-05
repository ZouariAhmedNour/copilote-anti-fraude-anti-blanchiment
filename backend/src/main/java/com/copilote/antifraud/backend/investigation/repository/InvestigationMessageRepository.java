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
     * Les N derniers messages CONVERSATIONNELS d'un dossier, du plus recent au
     * plus ancien.
     *
     * <p><b>C'est cette requete, et non la precedente, qui alimente le modele.</b>
     * Elle exclut les lignes {@code TOOL} et l'assistant intermediaire porteur de
     * {@code tool_calls}, pour une raison de protocole.</p>
     *
     * <p>L'API de chat impose qu'un message {@code tool} soit immediatement
     * precede de l'{@code assistant} qui l'a demande, avec des
     * {@code tool_call_id} strictement apparies. Or l'historique renvoye au
     * modele est borne par {@code investigation.copilot.history-max-messages},
     * c'est-a-dire coupe a un nombre de lignes : rien n'empeche cette coupe de
     * tomber entre un {@code assistant} et ses resultats d'outils. Le fournisseur
     * repondrait alors 400 — et seulement pour les dossiers dont la conversation
     * a depasse la borne, donc en production, longtemps apres la mise en service,
     * sur les dossiers les plus travailles.</p>
     *
     * <p>Ne rejouer que {@code USER} et {@code ASSISTANT} rend la troncature
     * inoffensive par construction : toute sous-liste d'une alternance
     * question / reponse reste une conversation valide. Le cout est que le modele
     * rappelle ses outils au tour suivant au lieu de relire d'anciens resultats —
     * ce qui est souhaitable : il travaille sur des donnees fraiches, et les
     * outils lisent la base locale, pas le fournisseur. Les lignes {@code TOOL}
     * restent en base et remontent au front : elles servent la tracabilite, pas
     * le contexte du modele.</p>
     */
    @Query("""
            select m from InvestigationMessage m
            where m.caseId = :caseId
              and m.role in (com.copilote.antifraud.backend.investigation.enums.MessageRole.USER,
                             com.copilote.antifraud.backend.investigation.enums.MessageRole.ASSISTANT)
            order by m.id desc
            """)
    List<InvestigationMessage> findReplayableByCaseId(@Param("caseId") Long caseId, Pageable pageable);

    /** Les lignes d'un tour precis, pour renvoyer la trace fraichement ecrite. */
    List<InvestigationMessage> findByCaseIdAndTurnIndexOrderByIdAsc(Long caseId, Integer turnIndex);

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
