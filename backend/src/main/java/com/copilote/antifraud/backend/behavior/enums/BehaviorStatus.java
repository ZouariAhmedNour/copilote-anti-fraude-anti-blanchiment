package com.copilote.antifraud.backend.behavior.enums;

/**
 * Etat du profil comportemental d'un client, tel que derive de la comparaison
 * entre sa <b>baseline</b> (historique mature) et sa <b>zone recente</b>.
 */
public enum BehaviorStatus {

    /**
     * Baseline trop pauvre pour servir de reference
     * (moins de {@code behavior.min-sample-size} transactions).
     * Aucune conclusion comportementale n'est possible.
     */
    INSUFFICIENT_DATA,

    /** Montants regroupes et pas de derive recente : comportement previsible. */
    STABLE,

    /**
     * Le comportement recent s'ecarte de la baseline (volume, rythme ou
     * montants), ou la dispersion est intermediaire. Derive, pas alerte.
     */
    CHANGING,

    /** Dispersion des montants elevee : le client n'a pas de montant de reference. */
    UNUSUAL,

    /**
     * Au moins une transaction de la zone recente presente un ecart critique
     * par rapport a la baseline (score agrege &gt;=
     * {@code behavior.high-risk-score-threshold}).
     *
     * <p><b>Il s'agit d'une intensite comportementale, pas d'un score de
     * risque metier.</b> Le module {@code risk} reste seul responsable de la
     * ponderation reglementaire, du montant d'exposition et de la decision
     * (blocage, declaration). Ce statut dit "ce client vient de faire quelque
     * chose qui ne lui ressemble pas du tout", rien de plus.</p>
     */
    HIGH_RISK
}