package com.copilote.antifraud.backend.behavior.stats;

import com.copilote.antifraud.backend.behavior.config.BehaviorProperties;
import com.copilote.antifraud.backend.behavior.enums.DeviationSeverity;
import lombok.Getter;

import java.util.List;

/**
 * Agregation de plusieurs ecarts en un score unique 0..100.
 *
 * <h2>Pourquoi pas une simple somme</h2>
 * Additionner les poids sature immediatement : trois signaux moyens
 * (30 + 30 + 30) donneraient 90, autant qu'un signal critique seul. Et rien
 * ne borne le total a 100.
 *
 * <h2>Combinaison retenue : noisy-OR</h2>
 * <pre>
 *   score = max + (100 - max) * (1 - PRODUIT(1 - w_i / 100))
 * </pre>
 * On part du signal le plus grave, puis chaque signal supplementaire consomme
 * une fraction de la marge restante. Proprietes utiles :
 * <ul>
 *   <li>bornee : le score ne depasse jamais 100 ;</li>
 *   <li>monotone : ajouter un signal ne fait jamais baisser le score ;</li>
 *   <li>un signal critique seul (90) reste plus grave que deux moyens (51) ;</li>
 *   <li>l'accumulation de signaux moyens progresse sans jamais saturer.</li>
 * </ul>
 *
 * <p><b>Ce score mesure une intensite comportementale, pas un risque metier.</b>
 * Il repond a "a quel point cette operation ne ressemble pas a ce client",
 * pas a "faut-il bloquer". La ponderation reglementaire reste au module
 * {@code risk}.</p>
 */
public final class BehaviorScoring {

    private BehaviorScoring() {
    }

    /** Resultat de l'agregation : le score et la severite globale qui en decoule. */
    @Getter
    public static final class Aggregate {

        private final double score;
        private final DeviationSeverity severity;

        Aggregate(double score, DeviationSeverity severity) {
            this.score = score;
            this.severity = severity;
        }

        public static Aggregate none() {
            return new Aggregate(0d, DeviationSeverity.NONE);
        }
    }

    /** Poids configure d'une severite, exprime sur 100. */
    public static double weightOf(DeviationSeverity severity, BehaviorProperties properties) {
        if (severity == null) {
            return 0d;
        }
        return switch (severity) {
            case CRITICAL -> properties.getWeightCritical();
            case HIGH -> properties.getWeightHigh();
            case MEDIUM -> properties.getWeightMedium();
            case LOW -> properties.getWeightLow();
            case NONE -> 0d;
        };
    }

    /**
     * Agrege une liste de poids (0..100) en un score unique.
     * Les valeurs nulles ou negatives sont ignorees.
     */
    public static Aggregate aggregate(List<Double> weights, BehaviorProperties properties) {
        if (weights == null || weights.isEmpty()) {
            return Aggregate.none();
        }

        // On repere le maximum par son INDICE et non par sa valeur : comparer
        // deux double avec == pour l'exclure ensuite serait fragile.
        int maxIndex = -1;
        double max = 0d;
        for (int i = 0; i < weights.size(); i++) {
            Double weight = weights.get(i);
            if (weight != null && weight > max) {
                max = weight;
                maxIndex = i;
            }
        }
        if (maxIndex < 0) {
            return Aggregate.none();
        }
        max = Math.min(max, 100d);

        // Produit des complements de tous les AUTRES signaux : chacun consomme
        // une fraction de la marge restante entre le maximum et 100.
        double complement = 1d;
        for (int i = 0; i < weights.size(); i++) {
            if (i == maxIndex) {
                continue;
            }
            Double weight = weights.get(i);
            if (weight == null || weight <= 0d) {
                continue;
            }
            complement *= (1d - Math.min(weight, 100d) / 100d);
        }

        double score = max + (100d - max) * (1d - complement);
        score = Math.max(0d, Math.min(100d, score));

        return new Aggregate(score, severityOf(score, properties));
    }

    /** Severite globale deduite du score agrege. */
    public static DeviationSeverity severityOf(double score, BehaviorProperties properties) {
        if (score >= properties.getScoreCritical()) {
            return DeviationSeverity.CRITICAL;
        }
        if (score >= properties.getScoreHigh()) {
            return DeviationSeverity.HIGH;
        }
        if (score >= properties.getScoreMedium()) {
            return DeviationSeverity.MEDIUM;
        }
        if (score > 0d) {
            return DeviationSeverity.LOW;
        }
        return DeviationSeverity.NONE;
    }
}