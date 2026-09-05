package com.copilote.antifraud.backend.investigation.repository.projection;

import com.copilote.antifraud.backend.investigation.enums.AlertVerdict;
/**
 * Repartition des verdicts d'un dossier, ou de l'ensemble du portefeuille.
 *
 * <p>Sert deux usages. Cote analyste, savoir combien d'alertes restent a
 * qualifier dans un dossier sans charger toutes les lignes. Cote pilotage, le
 * taux de {@code FALSE_POSITIVE} est le seul indicateur honnete de la qualite
 * du moteur de scoring : un type de regle qui produit 90 % de faux positifs est
 * une regle a retarifer, pas un succes.</p>
 */
public interface VerdictCount {

    AlertVerdict getVerdict();

    Long getTotal();
}
