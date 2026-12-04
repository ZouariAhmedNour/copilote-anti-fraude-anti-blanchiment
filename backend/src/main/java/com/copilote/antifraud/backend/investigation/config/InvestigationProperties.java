package com.copilote.antifraud.backend.investigation.config;

import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Reglages du module investigation, surchargeables par profil.
 *
 * <p>Volontairement court. Tout ce qui concerne le modele de langage vit dans
 * {@code CopilotProperties} : melanger les deux rendrait impossible de couper le
 * copilote sans toucher au fonctionnement des dossiers.</p>
 */
@Component
@ConfigurationProperties(prefix = "investigation")
@Getter
@Setter
@Slf4j
public class InvestigationProperties {

    /**
     * Ouverture automatique d'un dossier a chaque alerte declenchee.
     *
     * <p>Interrupteur d'arret. Si une regle mal tarifee se met a alerter sur
     * toutes les transactions, on coupe l'ouverture automatique sans arreter le
     * moteur de scoring, et les dossiers deja ouverts restent exploitables.</p>
     */
    private boolean autoOpenEnabled = true;

    /** Plafond dur sur la taille de la file de dossiers renvoyee au front. */
    private int caseListMaxSize = 200;

    /**
     * Exiger une conclusion redigee pour cloturer un dossier.
     *
     * <p>A {@code true} par defaut : une cloture sans conclusion ecrite n'a
     * aucune valeur devant un controleur. Passable a {@code false} pour les
     * tests.</p>
     */
    private boolean requireResolutionOnClose = true;

    /** Nombre maximal de tentatives d'ouverture en cas de course entre deux alertes. */
    private int openRetryAttempts = 3;

    // ==================================================================
    // Scan manuel d'un client
    //
    // Chemin PROVISOIRE, en attendant le module alerte. Il permet a un
    // analyste de constituer le dossier d'un client sans attendre qu'une
    // alerte se declenche d'elle-meme.
    // ==================================================================

    /**
     * Autoriser le scan manuel d'un client.
     *
     * <p>Separe de {@code autoOpenEnabled} a dessein : le jour ou le module
     * alerte de ton binome sera en place, le scan manuel deviendra un outil de
     * secours dont on voudra peut-etre couper l'acces tout en laissant
     * l'ouverture automatique tourner. Deux interrupteurs, deux decisions.</p>
     */
    private boolean manualScanEnabled = true;

    /**
     * Nombre maximal de transactions examinees par scan.
     *
     * <p>Ce plafond n'est pas cosmetique. Chaque transaction examinee coute une
     * evaluation complete du moteur de risque, dans sa propre transaction : une
     * lecture du profil comportemental, la detection des ecarts, la tarification
     * des regles et une ecriture. Un scan de cent transactions est une operation
     * de plusieurs secondes. Sans plafond, un client a dix mille operations
     * ferait expirer la requete HTTP au milieu du travail, laissant un dossier
     * a moitie constitue et aucun moyen de savoir ou ca s'est arrete.</p>
     */
    private int manualScanMaxTransactions = 100;

    /**
     * Gravite minimale pour retenir une transaction que le moteur n'a PAS
     * jugee alertante.
     *
     * <p>Le moteur ne declenche une alerte qu'au-dessus de son seuil configure.
     * Un scan manuel repond a une autre question : l'analyste a un doute sur ce
     * client et veut voir ce qui s'en approche. Ce reglage elargit la prise sans
     * toucher au seuil d'alerte lui-meme — les deux decisions restent
     * distinctes, et le dossier garde la trace de laquelle a joue.</p>
     *
     * <p>A {@code CRITICAL}, le scan ne retient plus que ce que le moteur avait
     * deja decide d'alerter, ou presque. A {@code NORMAL}, il retient tout, ce
     * qui produit des dossiers illisibles : c'est possible mais deconseille.</p>
     */
    private RiskLevel manualScanMinRiskLevel = RiskLevel.HIGH;

    @PostConstruct
    void validate() {
        if (caseListMaxSize < 1) {
            throw new IllegalStateException("investigation.case-list-max-size doit etre >= 1");
        }
        if (openRetryAttempts < 1) {
            throw new IllegalStateException("investigation.open-retry-attempts doit etre >= 1");
        }
        if (manualScanMaxTransactions < 1) {
            throw new IllegalStateException(
                    "investigation.manual-scan-max-transactions doit etre >= 1");
        }
        if (manualScanMinRiskLevel == null) {
            throw new IllegalStateException(
                    "investigation.manual-scan-min-risk-level est obligatoire");
        }
        if (!autoOpenEnabled) {
            log.warn("investigation.auto-open-enabled=false : aucune alerte n'ouvrira de dossier.");
        }
        if (!manualScanEnabled) {
            log.warn("investigation.manual-scan-enabled=false : le scan manuel d'un client "
                    + "repondra 400.");
        }
        if (manualScanMinRiskLevel == RiskLevel.NORMAL) {
            log.warn("investigation.manual-scan-min-risk-level=NORMAL : un scan manuel "
                    + "rattachera TOUTES les transactions examinees, y compris les plus banales. "
                    + "Les dossiers produits seront difficilement exploitables.");
        }
    }
}