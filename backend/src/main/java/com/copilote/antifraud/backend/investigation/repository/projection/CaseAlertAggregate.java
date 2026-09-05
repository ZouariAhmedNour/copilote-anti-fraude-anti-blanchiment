package com.copilote.antifraud.backend.investigation.repository.projection;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Agregat recalcule sur les alertes d'un dossier, pour rafraichir ses compteurs
 * denormalises en une seule requete.
 *
 * <p>Recalcul complet et non increment : un increment se desynchronise au
 * premier rejeu de screening, et l'ecart ne se voit jamais — le dossier
 * afficherait simplement sept alertes pour cinq lignes reelles. Une requete
 * d'agregation sur un index par {@code case_id} coute quelques dizaines de
 * microsecondes ; l'invariant vaut ce prix.</p>
 *
 * <p>Tous les getters peuvent renvoyer {@code null} si le dossier n'a plus
 * aucune alerte (cas d'un detachement) : les fonctions d'agregation SQL
 * renvoient {@code NULL} sur un ensemble vide, y compris apres
 * {@code coalesce} quand celui-ci porte sur {@code min}/{@code max}.</p>
 */
public interface CaseAlertAggregate {

    Long getAlertCount();

    Integer getMaxRiskScore();

    BigDecimal getTotalAmount();

    LocalDateTime getFirstActivityAt();

    LocalDateTime getLastActivityAt();
}
