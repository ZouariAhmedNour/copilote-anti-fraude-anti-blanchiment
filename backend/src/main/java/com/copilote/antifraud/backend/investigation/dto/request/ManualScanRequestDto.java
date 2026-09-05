package com.copilote.antifraud.backend.investigation.dto.request;

import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Demande de scan manuel des transactions d'un client.
 *
 * <h2>Pourquoi une justification obligatoire</h2>
 * <p>Un scan manuel est un acte discretionnaire : c'est un humain qui decide
 * d'aller regarder ce client-la plutot qu'un autre. En LCB-FT, une investigation
 * declenchee sans motif ecrit est une investigation qu'on ne peut pas defendre
 * devant un controleur — et, dans l'autre sens, un motif ecrit protege
 * l'analyste qui a eu raison de creuser. La justification est reprise dans le
 * motif de rattachement des transactions retenues, donc elle survit dans le
 * dossier.</p>
 *
 * <p>Tous les autres champs sont facultatifs : les valeurs par defaut viennent
 * de {@code InvestigationProperties}, pour que le front n'ait pas a les
 * connaitre ni a les repliquer.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Parametres d'un scan manuel des transactions d'un client")
public class ManualScanRequestDto {

    /**
     * Motif de l'ouverture, obligatoire.
     *
     * <p>Plafonne a 300 caracteres et non a 500 : le motif est recopie dans
     * {@code alert_reason}, colonne limitee a 500, en compagnie d'un prefixe et
     * du nom de l'analyste. Laisser 500 ici garantirait une troncature a chaque
     * usage.</p>
     */
    @NotBlank(message = "Le motif du scan est obligatoire")
    @Size(max = 300, message = "Le motif ne doit pas depasser 300 caracteres")
    @Schema(description = "Pourquoi ce client est examine. Repris dans le motif de "
            + "rattachement des transactions retenues.",
            example = "Signalement interne : virements repetes vers un pays sous surveillance",
            requiredMode = Schema.RequiredMode.REQUIRED)
    private String reason;

    /**
     * Nombre de transactions a examiner, les plus recentes d'abord.
     *
     * <p>{@code null} pour prendre la valeur configuree. Une valeur superieure
     * au plafond du serveur est ramenee a ce plafond sans erreur : le front
     * n'a pas a connaitre la limite pour rester correct.</p>
     */
    @Min(value = 1, message = "Il faut examiner au moins une transaction")
    @Max(value = 500, message = "Un scan de plus de 500 transactions n'est pas raisonnable")
    @Schema(description = "Transactions les plus recentes a examiner. Plafonne cote serveur "
            + "par investigation.manual-scan-max-transactions.", example = "50")
    private Integer maxTransactions;

    /**
     * Gravite minimale pour retenir une transaction sans alerte declenchee.
     *
     * <p>{@code null} pour prendre la valeur configuree. Permet a un superviseur
     * de resserrer ponctuellement ({@code CRITICAL}) sans modifier la
     * configuration du serveur.</p>
     */
    @Schema(description = "Niveau de risque minimal retenu, en plus des alertes "
            + "effectivement declenchees.", example = "HIGH")
    private RiskLevel minRiskLevel;
}