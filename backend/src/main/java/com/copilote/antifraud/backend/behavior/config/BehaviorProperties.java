package com.copilote.antifraud.backend.behavior.config;

import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Parametrage du module comportemental.
 *
 * <p>Toutes les valeurs sont surchargeables dans {@code application.properties}
 * via le prefixe {@code behavior.*} (relaxed binding : {@code habitMinOccurrences}
 * s'ecrit {@code behavior.habit-min-occurrences}).</p>
 *
 * <h2>Decoupage de la fenetre d'observation</h2>
 * <pre>
 *   |&lt;--------------- windowDays (90 j) ---------------&gt;|
 *   |&lt;----------- baseline (83 j) -----------&gt;|&lt;- 7 j -&gt;|
 *   windowStart                        baselineEnd      now
 * </pre>
 * La <b>baseline</b> est la seule zone qui alimente les statistiques et les
 * habitudes. Les {@code maturityDays} derniers jours forment la <b>zone
 * recente</b> : elle est <i>jugee</i> contre la baseline, jamais integree dedans.
 * C'est ce decalage qui empeche une rafale d'attaque de se declarer
 * elle-meme "habituelle" (auto-blanchiment).
 */
@Component
@ConfigurationProperties(prefix = "behavior")
@Getter
@Setter
public class BehaviorProperties {

    // ------------------------------------------------------------------
    // Fenetre d'observation
    // ------------------------------------------------------------------

    /** Profondeur totale d'historique consideree, en jours. */
    private int windowDays = 90;

    /**
     * Duree de la zone recente, exclue de la baseline.
     * Une transaction doit avoir au moins cet age pour compter comme
     * reference. C'est le delai de "maturation" du comportement.
     */
    private int maturityDays = 7;

    /** Nombre minimal de transactions dans la BASELINE pour qu'un profil soit exploitable. */
    private int minSampleSize = 5;

    // ------------------------------------------------------------------
    // Maturation des habitudes (pays / beneficiaire / heure)
    // ------------------------------------------------------------------

    /** Occurrences minimales dans la baseline. */
    private int habitMinOccurrences = 3;

    /**
     * Jours CALENDAIRES distincts minimaux.
     * Critere anti-rafale : 5 virements dans la meme nuit = 1 seul jour
     * distinct, donc jamais une habitude.
     */
    private int habitMinDistinctDays = 2;

    /** Part minimale du volume de transactions de la baseline. */
    private double habitMinShare = 0.05;

    /**
     * Nombre d'occurrences au-dela duquel le critere de part est ignore.
     * Sert aux clients tres diversifies, ou chaque destinataire recurrent
     * represente mecaniquement moins de {@link #habitMinShare}.
     */
    private int habitStrongOccurrences = 8;

    // ------------------------------------------------------------------
    // Anomalie de montant - z-score robuste (mediane + MAD), methode primaire
    // ------------------------------------------------------------------

    /**
     * Seuils du z-score modifie d'Iglewicz-Hoaglin :
     * {@code 0.6745 * (x - mediane) / MAD}.
     * Contrairement a l'ecart-type, le MAD n'est pas gonfle par les valeurs
     * extremes qu'on cherche justement a detecter.
     */
    private double robustZMedium = 3.5;
    private double robustZHigh = 6.0;
    private double robustZCritical = 10.0;

    // ------------------------------------------------------------------
    // Repli 1 : z-score classique (si MAD = 0)
    // ------------------------------------------------------------------

    private double zScoreMedium = 2.0;
    private double zScoreHigh = 3.0;
    private double zScoreCritical = 5.0;

    // ------------------------------------------------------------------
    // Repli 2 : ratio a la mediane (si MAD = 0 ET ecart-type = 0)
    // ------------------------------------------------------------------

    private double medianRatioMedium = 3.0;
    private double medianRatioHigh = 5.0;
    private double medianRatioCritical = 10.0;

    // ------------------------------------------------------------------
    // Heures
    // ------------------------------------------------------------------

    /** Debut de la plage nocturne (inclus, 0..23). */
    private int nightHourStart = 0;

    /** Fin de la plage nocturne (inclus, 0..23). Peut etre &lt; nightHourStart (plage a cheval sur minuit). */
    private int nightHourEnd = 5;

    /**
     * Tolerance en heures autour d'un creneau habituel.
     * Un client qui paie a 14 h n'est pas "anormal" a 15 h : sans cette
     * tolerance, un historique de 9 transactions rendrait 15 heures sur 24
     * suspectes.
     */
    private int hourTolerance = 1;

    /**
     * Part de transactions nocturnes au-dela de laquelle le client est
     * considere comme habituellement actif la nuit : la severite d'une heure
     * nocturne inhabituelle est alors abaissee.
     */
    private double nightTolerantShare = 0.10;

    // ------------------------------------------------------------------
    // Rafale
    // ------------------------------------------------------------------

    private int burstWindowMinutes = 10;
    private int burstMinCount = 5;

    // ------------------------------------------------------------------
    // Frequence
    // ------------------------------------------------------------------

    private double frequencyDailyMultiplier = 3.0;
    private int frequencyMinDailyCount = 3;

    // ------------------------------------------------------------------
    // Derivation du statut
    // ------------------------------------------------------------------

    /** Ratio (zone recente / baseline) a partir duquel on parle de derive. */
    private double changingRatioThreshold = 1.5;

    /** Coefficient de variation en dessous duquel le comportement est regulier. */
    private double stableCvThreshold = 0.5;

    /** Coefficient de variation au-dela duquel le comportement est erratique. */
    private double unusualCvThreshold = 1.0;

    /**
     * Score d'ecart (0..100) observe dans la zone recente a partir duquel le
     * profil bascule en {@code HIGH_RISK}.
     */
    private double highRiskScoreThreshold = 70.0;

    // ------------------------------------------------------------------
    // Poids des severites dans le score agrege
    // ------------------------------------------------------------------

    private double weightLow = 10.0;
    private double weightMedium = 30.0;
    private double weightHigh = 60.0;
    private double weightCritical = 90.0;

    // ------------------------------------------------------------------
    // Severite globale deduite du score agrege
    // ------------------------------------------------------------------

    private double scoreMedium = 30.0;
    private double scoreHigh = 60.0;
    private double scoreCritical = 80.0;

    // ------------------------------------------------------------------
    // Batch
    // ------------------------------------------------------------------

    /** Frequence des lignes de log de progression pendant le recalcul global. */
    private int batchLogEvery = 100;

    // ------------------------------------------------------------------
    // Derives
    // ------------------------------------------------------------------

    /** Duree de la baseline, en jours : {@code windowDays - maturityDays}. */
    public int getBaselineDays() {
        return Math.max(1, windowDays - maturityDays);
    }

    /**
     * Coherence verifiee au demarrage : mieux vaut un echec immediat qu'un
     * profil calcule sur une fenetre absurde.
     */
    @PostConstruct
    void validate() {
        if (windowDays < 1) {
            throw new IllegalStateException("behavior.window-days doit etre >= 1 (recu " + windowDays + ")");
        }
        if (maturityDays < 0) {
            throw new IllegalStateException("behavior.maturity-days doit etre >= 0 (recu " + maturityDays + ")");
        }
        if (maturityDays >= windowDays) {
            throw new IllegalStateException(
                    "behavior.maturity-days (" + maturityDays + ") doit etre strictement inferieur a "
                            + "behavior.window-days (" + windowDays + "), sinon la baseline est vide");
        }
        if (nightHourStart < 0 || nightHourStart > 23 || nightHourEnd < 0 || nightHourEnd > 23) {
            throw new IllegalStateException("behavior.night-hour-start/end doivent etre dans 0..23");
        }
        if (habitMinOccurrences < 1 || habitMinDistinctDays < 1) {
            throw new IllegalStateException("behavior.habit-min-occurrences et habit-min-distinct-days doivent etre >= 1");
        }
    }
}