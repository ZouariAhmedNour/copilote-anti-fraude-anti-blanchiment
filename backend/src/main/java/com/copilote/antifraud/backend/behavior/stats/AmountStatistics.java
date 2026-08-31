package com.copilote.antifraud.backend.behavior.stats;

import lombok.Getter;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Statistiques descriptives d'une serie de montants, calculees une seule fois
 * et immuables ensuite.
 *
 * <p>En plus de la moyenne et de l'ecart-type, cette classe expose le
 * <b>MAD</b> (Median Absolute Deviation). C'est la mesure de dispersion a
 * utiliser pour detecter des valeurs extremes : l'ecart-type est lui-meme
 * gonfle par les outliers qu'on cherche a reperer, alors que la mediane et le
 * MAD y sont insensibles.</p>
 *
 * <p>Exemple concret : sur 9 virements autour de 100 DT et 5 virements de
 * 3000 DT, l'ecart-type monte a ~1400 et le z-score classique de 3000 tombe a
 * 1,35 (sous tous les seuils raisonnables). La mediane reste a ~100 et le MAD
 * a ~40 : le z-score robuste vaut alors ~48. L'anomalie redevient visible.</p>
 */
@Getter
public final class AmountStatistics {

    /** Constante d'Iglewicz-Hoaglin : 1 / 1.4826, facteur de consistance du MAD sur une loi normale. */
    public static final double MAD_SCALE = 0.6745d;

    private final int count;
    private final double sum;
    private final double mean;
    private final double median;
    private final double stdDeviation;
    private final double mad;
    private final double min;
    private final double max;
    private final double percentile95;
    private final double percentile99;
    private final double coefficientVariation;

    private AmountStatistics(int count, double sum, double mean, double median, double stdDeviation,
                             double mad, double min, double max,
                             double percentile95, double percentile99, double coefficientVariation) {
        this.count = count;
        this.sum = sum;
        this.mean = mean;
        this.median = median;
        this.stdDeviation = stdDeviation;
        this.mad = mad;
        this.min = min;
        this.max = max;
        this.percentile95 = percentile95;
        this.percentile99 = percentile99;
        this.coefficientVariation = coefficientVariation;
    }

    /** Instance neutre, pour un echantillon vide. */
    public static AmountStatistics empty() {
        return new AmountStatistics(0, 0d, 0d, 0d, 0d, 0d, 0d, 0d, 0d, 0d, 0d);
    }

    /**
     * Calcule toutes les statistiques d'un coup.
     * La liste recue n'est jamais modifiee : une copie triee est utilisee en interne.
     */
    public static AmountStatistics of(List<BigDecimal> amounts) {
        if (amounts == null || amounts.isEmpty()) {
            return empty();
        }

        List<Double> sorted = new ArrayList<>(amounts.size());
        double sum = 0d;
        for (BigDecimal amount : amounts) {
            if (amount == null) {
                continue;
            }
            double value = amount.doubleValue();
            sorted.add(value);
            sum += value;
        }
        if (sorted.isEmpty()) {
            return empty();
        }
        Collections.sort(sorted);

        int n = sorted.size();
        double mean = sum / n;

        // Variance d'echantillon (denominateur n-1) : la baseline est un
        // echantillon du comportement du client, pas la population entiere.
        double variance = 0d;
        if (n > 1) {
            double acc = 0d;
            for (double value : sorted) {
                double delta = value - mean;
                acc += delta * delta;
            }
            variance = acc / (n - 1);
        }
        double stdDeviation = Math.sqrt(variance);

        double median = percentile(sorted, 50d);

        // MAD = mediane des ecarts absolus a la mediane.
        List<Double> deviations = new ArrayList<>(n);
        for (double value : sorted) {
            deviations.add(Math.abs(value - median));
        }
        Collections.sort(deviations);
        double mad = percentile(deviations, 50d);

        double cv = mean != 0d ? stdDeviation / mean : 0d;

        return new AmountStatistics(
                n,
                sum,
                mean,
                median,
                stdDeviation,
                mad,
                sorted.get(0),
                sorted.get(n - 1),
                percentile(sorted, 95d),
                percentile(sorted, 99d),
                cv
        );
    }

    /**
     * Percentile par interpolation lineaire sur une liste DEJA TRIEE croissante.
     * {@code p} est exprime en pourcentage (50 = mediane).
     */
    public static double percentile(List<Double> sortedValues, double p) {
        if (sortedValues == null || sortedValues.isEmpty()) {
            return 0d;
        }
        int n = sortedValues.size();
        if (n == 1) {
            return sortedValues.get(0);
        }
        double rank = (p / 100d) * (n - 1);
        int lower = (int) Math.floor(rank);
        int upper = (int) Math.ceil(rank);
        if (lower == upper) {
            return sortedValues.get(lower);
        }
        double weight = rank - lower;
        return sortedValues.get(lower) * (1d - weight) + sortedValues.get(upper) * weight;
    }

    /**
     * Z-score modifie d'Iglewicz-Hoaglin : {@code 0.6745 * (x - mediane) / MAD}.
     * Renvoie 0 si le MAD est nul (tous les montants identiques) : c'est a
     * l'appelant de basculer sur un repli.
     */
    public double robustZScore(double value) {
        if (mad <= 0d) {
            return 0d;
        }
        return MAD_SCALE * (value - median) / mad;
    }

    /** Z-score classique. Renvoie 0 si l'ecart-type est nul. */
    public double zScore(double value) {
        if (stdDeviation <= 0d) {
            return 0d;
        }
        return (value - mean) / stdDeviation;
    }

    public boolean hasRobustDispersion() {
        return mad > 0d;
    }

    public boolean hasDispersion() {
        return stdDeviation > 0d;
    }
}