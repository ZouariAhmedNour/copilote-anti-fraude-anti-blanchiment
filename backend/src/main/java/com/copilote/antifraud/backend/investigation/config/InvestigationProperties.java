package com.copilote.antifraud.backend.investigation.config;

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

    @PostConstruct
    void validate() {
        if (caseListMaxSize < 1) {
            throw new IllegalStateException("investigation.case-list-max-size doit etre >= 1");
        }
        if (openRetryAttempts < 1) {
            throw new IllegalStateException("investigation.open-retry-attempts doit etre >= 1");
        }
        if (!autoOpenEnabled) {
            log.warn("investigation.auto-open-enabled=false : aucune alerte n'ouvrira de dossier.");
        }
    }
}
