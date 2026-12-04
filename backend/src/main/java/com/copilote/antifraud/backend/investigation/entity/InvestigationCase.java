package com.copilote.antifraud.backend.investigation.entity;

import com.copilote.antifraud.backend.investigation.enums.InvestigationPriority;
import com.copilote.antifraud.backend.investigation.enums.InvestigationStatus;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Dossier d'investigation : l'ensemble des alertes d'un client soumises a
 * l'analyse d'un humain.
 *
 * <h2>Pourquoi une entite et non une vue calculee</h2>
 * <p>On pourrait reconstituer un dossier a la volee en groupant les
 * {@code risk_assessment} en alerte par client. Mais un dossier porte ce
 * qu'aucune requete ne peut deviner : qui l'analyse, ou il en est, ce qui a ete
 * conclu, et l'historique des echanges avec le copilote. C'est le livrable
 * metier de la LCB-FT, pas un affichage.</p>
 *
 * <h2>{@code clientId} en identifiant nu, deliberement</h2>
 * <p>Pas de {@code @ManyToOne Client}, pour deux raisons. La premiere reprend
 * le choix du module risk : le module reste lisible seul et le dossier survit
 * comme piste d'audit. La seconde est une protection concrete — toute la PII du
 * projet vit dans {@code client}. Si le dossier exposait l'association, un
 * {@code getClient().getFirstName()} distrait dans un outil du copilote
 * enverrait un nom de personne a Groq. Avec un {@code Long}, cette donnee n'est
 * pas atteignable depuis l'agregat. L'integrite referentielle reste assuree par
 * la cle etrangere declaree dans la migration.</p>
 *
 * <h2>Un seul dossier vivant par client</h2>
 * <p>Impose par l'index unique partiel {@code uq_investigation_case_open_client}
 * et non par le seul code de service : deux alertes evaluees en parallele sur le
 * meme client ouvriraient sinon deux dossiers concurrents, et aucune des deux
 * transactions ne verrait l'autre.</p>
 */
@Entity
@Table(
        name = "investigation_case",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_investigation_case_reference", columnNames = "reference"),
        indexes = {
                @Index(name = "idx_investigation_case_client", columnList = "client_id"),
                @Index(name = "idx_investigation_case_status", columnList = "status"),
                @Index(name = "idx_investigation_case_assigned", columnList = "assigned_to")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InvestigationCase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Reference metier lisible, du type {@code INV-2026-000042}.
     *
     * <p>C'est elle que l'analyste cite dans un rapport ou une declaration.
     * L'id technique ne quitte jamais l'application.</p>
     */
    @NotNull
    @Size(max = 30)
    @Column(name = "reference", length = 30, nullable = false, updatable = false)
    private String reference;

    /** Client sous investigation. Identifiant nu : voir le javadoc de classe. */
    @NotNull
    @Column(name = "client_id", nullable = false, updatable = false)
    private Long clientId;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 30, nullable = false)
    private InvestigationStatus status;

    /**
     * Urgence derivee du pire niveau de risque rattache, jamais saisie a la
     * main. Ne peut que monter tant que le dossier est vivant.
     */
    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "priority", length = 20, nullable = false)
    private InvestigationPriority priority;

    /** Intitule genere a l'ouverture, que l'analyste peut reformuler. */
    @NotNull
    @Size(max = 255)
    @Column(name = "title", length = 255, nullable = false)
    private String title;

    // ------------------------------------------------------------------
    // Compteurs denormalises
    //
    // La liste des dossiers est l'ecran d'accueil de l'analyste. Sans ces
    // colonnes, chaque ligne couterait un COUNT et un SUM sur
    // investigation_case_alert. Meme choix que factor_count sur
    // risk_assessment.
    //
    // INVARIANT : alertCount est egal au nombre de lignes
    // investigation_case_alert de ce dossier. Toute ecriture dans la table de
    // liaison doit passer par le recalcul du service, jamais par un
    // increment local — un increment se desynchronise au premier rejeu.
    // ------------------------------------------------------------------

    @NotNull
    @Column(name = "alert_count", nullable = false)
    private Integer alertCount;

    /** Somme des montants des transactions alertees. */
    @NotNull
    @Column(name = "total_amount", nullable = false, precision = 18, scale = 2)
    private BigDecimal totalAmount;

    @NotNull
    @Column(name = "max_risk_score", nullable = false)
    private Integer maxRiskScore;

    @Enumerated(EnumType.STRING)
    @Column(name = "max_risk_level", length = 20)
    private RiskLevel maxRiskLevel;

    /**
     * Bornes de l'activite suspecte, calculees sur les DATES DE TRANSACTION
     * des alertes rattachees, pas sur leur date de rattachement.
     *
     * <p>Nuance qui compte : un screening en lot rattache cinquante alertes a
     * la meme seconde. Les dates de rattachement seraient alors toutes
     * identiques et ne diraient rien. Les dates de transaction, elles, portent
     * le signal reel — les cinq virements de 3 h du matin.</p>
     */
    @Column(name = "first_alert_at")
    private LocalDateTime firstAlertAt;

    @Column(name = "last_alert_at")
    private LocalDateTime lastAlertAt;

    /**
     * Analyste en charge, sous la forme du {@code preferred_username} du jeton.
     *
     * <p>Chaine et non cle etrangere vers {@code users} : la piste d'audit doit
     * survivre a la suppression du compte. Un dossier de 2026 doit continuer a
     * dire qui l'a traite meme si la personne a quitte la banque.</p>
     */
    @Size(max = 150)
    @Column(name = "assigned_to", length = 150)
    private String assignedTo;

    /** Conclusion redigee par l'analyste a la cloture. */
    @Size(max = 1000)
    @Column(name = "resolution", length = 1000)
    private String resolution;

    @Column(name = "opened_at", nullable = false, updatable = false)
    private LocalDateTime openedAt;

    /**
     * Date de cloture. La contrainte {@code ck_investigation_case_closed_at}
     * lie ce champ au statut dans les deux sens : un dossier clos la porte
     * obligatoirement, un dossier vivant obligatoirement pas. Une reouverture
     * doit donc remettre ce champ a {@code null}.
     */
    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (openedAt == null) {
            openedAt = now;
        }
        updatedAt = now;
        if (status == null) {
            status = InvestigationStatus.OPEN;
        }
        if (priority == null) {
            priority = InvestigationPriority.LOW;
        }
        if (alertCount == null) {
            alertCount = 0;
        }
        if (totalAmount == null) {
            totalAmount = BigDecimal.ZERO;
        }
        if (maxRiskScore == null) {
            maxRiskScore = 0;
        }
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    /** Le dossier accepte-t-il encore de nouvelles alertes ? */
    public boolean isLive() {
        return status != null && !status.isTerminal();
    }
}
