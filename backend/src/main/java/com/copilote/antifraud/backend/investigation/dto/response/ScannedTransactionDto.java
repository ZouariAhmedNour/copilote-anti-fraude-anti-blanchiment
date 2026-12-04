package com.copilote.antifraud.backend.investigation.dto.response;

import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Sort d'une transaction passee au scan.
 *
 * <p>Renvoye pour TOUTES les transactions examinees, retenues ou non. C'est ce
 * qui rend le scan comprehensible : sans les ecartees, l'analyste voit « 50
 * examinees, 3 retenues » sans savoir si les 47 autres etaient propres ou si son
 * seuil etait trop haut. Ici il lit le score de chacune et peut relancer avec un
 * seuil plus bas en connaissance de cause.</p>
 *
 * <p>Aucune PII : identifiant de transaction, reference, mesures. Ni nom de
 * beneficiaire, ni RIB, ni motif de virement — ce dernier etant du texte libre
 * saisi par le client, donc une surface d'injection qu'on ne fait pas remonter
 * sans raison.</p>
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Sort d'une transaction examinee par le scan")
public class ScannedTransactionDto {

    @Schema(example = "18")
    private Long transactionId;

    @Schema(description = "Reference metier de la transaction", example = "TRX-2026-000188")
    private String transactionReference;

    @Schema(description = "Score de risque calcule, borne a 100", example = "92")
    private Integer riskScore;

    @Schema(example = "CRITICAL")
    private RiskLevel riskLevel;

    @Schema(description = "Le moteur a-t-il declenche une alerte ?", example = "true")
    private Boolean alertTriggered;

    /**
     * Faux quand le moteur n'a pas pu juger, faute de reference comportementale.
     *
     * <p>A ne pas confondre avec un score bas concluant : ici le moteur n'a pas
     * dit « cette operation est normale », il a dit « je ne peux pas me
     * prononcer ». Le scan retient quand meme la transaction si son niveau
     * atteint le seuil, mais ce drapeau evite a l'analyste de lire un quitus
     * dans un score de 10.</p>
     */
    @Schema(description = "Faux si aucune baseline comportementale n'existait", example = "true")
    private Boolean conclusive;

    @Schema(description = "La transaction a-t-elle ete rattachee au dossier ?", example = "true")
    private Boolean retained;

    /**
     * Vrai si la transaction figurait DEJA dans un dossier avant ce scan.
     *
     * <p>Distinction utile : un scan qui annonce « 5 retenues » dont 5 deja
     * presentes n'a rien apporte, et c'est une information, pas un echec.</p>
     */
    @Schema(description = "La transaction etait deja rattachee avant ce scan", example = "false")
    private Boolean alreadyLinked;

    @Schema(description = "Pourquoi elle a ete retenue ou ecartee",
            example = "Retenue : alerte declenchee par le moteur")
    private String outcome;
}