package com.copilote.antifraud.backend.investigation.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Compte rendu d'un scan manuel.
 *
 * <h2>Pourquoi un compte rendu et pas le dossier</h2>
 * <p>On pourrait renvoyer directement le {@link InvestigationCaseResponseDto}
 * resultant, ce qui epargnerait un aller-retour au front. Mais l'analyste a
 * deux questions distinctes : « qu'a fait mon scan ? » et « a quoi ressemble le
 * dossier ? ». Fondre les deux ferait disparaitre la premiere : le detail des
 * transactions ecartees, qui est justement ce qui permet de decider s'il faut
 * relancer avec un seuil plus bas, n'a pas sa place dans une vue de dossier.
 * Le front enchaine sur {@code GET /cases/{caseId}} avec le {@code caseId}
 * renvoye ici.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Compte rendu d'un scan manuel des transactions d'un client")
public class ManualScanResponseDto {

    @Schema(example = "7")
    private Long caseId;

    @Schema(description = "Reference metier du dossier alimente ou ouvert",
            example = "INV-2026-000042")
    private String caseReference;

    @Schema(example = "4")
    private Long clientId;

    /**
     * Vrai si le dossier n'existait pas avant le scan.
     *
     * <p>Calcule en constatant l'absence de dossier vivant AVANT la boucle, et
     * non d'apres le resultat du rattachement. La nuance a une cause precise :
     * pendant le scan, le moteur de risque publie ses evenements d'alerte et le
     * listener automatique peut ouvrir le dossier avant que le scan ne s'y
     * prenne. Se fier au resultat du rattachement afficherait alors
     * « dossier existant » pour un dossier que le scan vient de faire naitre.</p>
     */
    @Schema(description = "Le dossier a-t-ete ouvert par ce scan ?", example = "true")
    private Boolean caseCreated;

    @Schema(description = "Transactions passees au moteur de risque", example = "50")
    private Integer transactionsExamined;

    @Schema(description = "Transactions retenues comme suspectes", example = "6")
    private Integer transactionsRetained;

    @Schema(description = "Parmi les retenues, celles qui figuraient deja au dossier",
            example = "2")
    private Integer alreadyLinked;

    @Schema(description = "Nouvelles liaisons creees par ce scan", example = "4")
    private Integer newlyLinked;

    /**
     * Vrai si le client avait plus de transactions que le plafond du scan.
     *
     * <p>Sans ce drapeau, un scan plafonne a cent sur un client qui en a trois
     * mille laisserait croire a un examen exhaustif. C'est le genre de silence
     * qui se paie en reunion de conformite.</p>
     */
    @Schema(description = "Le plafond a-t-il tronque l'examen ?", example = "false")
    private Boolean truncated;

    @Schema(description = "Nombre total de transactions du client, tous scans confondus",
            example = "50")
    private Long clientTransactionCount;

    @Schema(description = "Duree du scan en millisecondes", example = "4820")
    private Long durationMs;

    @Schema(description = "Resume lisible, affichable tel quel",
            example = "6 transactions suspectes sur 50 examinees. 4 nouvelles liaisons.")
    private String summary;

    @Schema(description = "Sort de chaque transaction examinee, la plus risquee d'abord")
    private List<ScannedTransactionDto> transactions;
}