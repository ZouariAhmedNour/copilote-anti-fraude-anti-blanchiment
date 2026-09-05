package com.copilote.antifraud.backend.investigation.entity;

import com.copilote.antifraud.backend.investigation.enums.MessageRole;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Un message de la conversation entre l'analyste et le copilote.
 *
 * <h2>Pourquoi persister la trace d'outillage et pas seulement les reponses</h2>
 * <p>En LCB-FT, une recommandation issue d'un modele doit pouvoir etre
 * expliquee et rejouee des mois plus tard, devant un controleur. On garde donc
 * non seulement ce que le modele a repondu, mais quels outils il a appeles, avec
 * quels arguments, quel modele a effectivement servi, et ce que ca a coute en
 * jetons. Sans cette trace, « le systeme a dit que c'etait suspect » n'est pas
 * une justification.</p>
 *
 * <h2>Le prompt systeme n'est pas persiste comme historique</h2>
 * <p>Il est reconstruit a chaque appel a partir de la configuration et du
 * dossier. Le stocker le figerait : une amelioration des consignes ne
 * s'appliquerait jamais aux dossiers existants. Le role {@code SYSTEM} reste
 * neanmoins autorise par la contrainte de base, pour le jour ou on voudrait
 * archiver le prompt exact d'un echange donne.</p>
 */
@Entity
@Table(
        name = "investigation_message",
        indexes = {
                @Index(name = "idx_investigation_message_case", columnList = "case_id, id"),
                @Index(name = "idx_investigation_message_turn", columnList = "case_id, turn_index")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InvestigationMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @Column(name = "case_id", nullable = false, updatable = false)
    private Long caseId;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "role", length = 20, nullable = false)
    private MessageRole role;

    /**
     * Contenu du message. {@code columnDefinition = "TEXT"} explicite : une
     * synthese de dossier depasse largement les 255 caracteres que Hibernate
     * associerait par defaut a un {@code String}, et {@code ddl-auto=validate}
     * ne pardonne pas un ecart de type entre l'entite et la migration.
     */
    @Column(name = "content", columnDefinition = "TEXT")
    private String content;

    // ------------------------------------------------------------------
    // Trace d'outillage
    //
    // Message TOOL      : toolName, toolCallId et toolArguments decrivent
    //                     l'appel dont ce message porte le resultat.
    // Message ASSISTANT : toolCalls porte le tableau JSON brut des appels
    //                     demandes par le modele a ce tour.
    // ------------------------------------------------------------------

    @Size(max = 100)
    @Column(name = "tool_name", length = 100)
    private String toolName;

    @Size(max = 100)
    @Column(name = "tool_call_id", length = 100)
    private String toolCallId;

    @Column(name = "tool_arguments", columnDefinition = "TEXT")
    private String toolArguments;

    @Column(name = "tool_calls", columnDefinition = "TEXT")
    private String toolCalls;

    /**
     * Modele qui a reellement repondu, tel que renvoye par l'API — pas celui
     * configure. La configuration change ; la trace doit dire ce qui a servi
     * ce jour-la.
     */
    @Size(max = 100)
    @Column(name = "model", length = 100)
    private String model;

    @Column(name = "prompt_tokens")
    private Integer promptTokens;

    @Column(name = "completion_tokens")
    private Integer completionTokens;

    @Column(name = "latency_ms")
    private Integer latencyMs;

    @Size(max = 30)
    @Column(name = "finish_reason", length = 30)
    private String finishReason;

    /** Auteur d'un message {@code USER} ({@code preferred_username} du jeton). */
    @Size(max = 150)
    @Column(name = "author", length = 150)
    private String author;

    /**
     * Numero d'echange. Une question d'analyste produit un message
     * {@code USER}, N couples {@code ASSISTANT}/{@code TOOL} d'outillage, puis
     * la reponse finale : tous portent le meme {@code turnIndex}, ce qui permet
     * au front de replier la mecanique sous l'echange.
     */
    @NotNull
    @Column(name = "turn_index", nullable = false)
    private Integer turnIndex;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (turnIndex == null) {
            turnIndex = 0;
        }
    }
}
