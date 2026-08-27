package com.copilote.antifraud.backend.behavior.stats;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Immutable summary statistics computed over a set of transaction amounts.
 *
 * <p>All figures are computed in {@code double} for speed and simplicity; the
 * service converts them back to scaled {@link BigDecimal} before persistence.
 * The standard deviation is the <b>sample</b> standard deviation (divides by
 * n-1); with fewer than two values it is 0, which the analysis service handles
 * via a median-ratio fallback so a new client never gets an infinite z-score.</p>
 */
public final class AmountStatistics {

    private final int count;
    private final double sum;
    private final double mean;
    private final double median;
    private final double standardDeviation;
    private final double min;
    private final double max;
    private final double percentile95;
    private final double percentile99;
    private final double coefficientOfVariation;

    private AmountStatistics(int count, double sum, double mean, double median, double standardDeviation,
                             double min, double max, double percentile95, double percentile99,
                             double coefficientOfVariation) {
        this.count = count;
        this.sum = sum;
        this.mean = mean;
        this.median = median;
        this.standardDeviation = standardDeviation;
        this.min = min;
        this.max = max;
        this.percentile95 = percentile95;
        this.percentile99 = percentile99;
        this.coefficientOfVariation = coefficientOfVariation;
    }

    /** Empty statistics (no data). */
    public static AmountStatistics empty() {
        return new AmountStatistics(0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    }

    /**
     * Compute statistics over the given amounts. The input list is not modified.
     */
    public static AmountStatistics of(List<BigDecimal> amounts) {
        if (amounts == null || amounts.isEmpty()) {
            return empty();
        }

        List<Double> values = new ArrayList<>(amounts.size());
        double sum = 0d;
        for (BigDecimal a : amounts) {
            if (a == null) {
                continue;
            }
            double v = a.doubleValue();
            values.add(v);
            sum += v;
        }
        if (values.isEmpty()) {
            return empty();
        }

        Collections.sort(values);
        int n = values.size();
        double mean = sum / n;

        double variance = 0d;
        if (n > 1) {
            double acc = 0d;
            for (double v : values) {
                double d = v - mean;
                acc += d * d;
            }
            variance = acc / (n - 1); // sample variance
        }
        double stdDev = Math.sqrt(variance);

        double min = values.get(0);
        double max = values.get(n - 1);
        double median = percentile(values, 50);
        double p95 = percentile(values, 95);
        double p99 = percentile(values, 99);
        double cv = mean != 0d ? stdDev / mean : 0d;

        return new AmountStatistics(n, sum, mean, median, stdDev, min, max, p95, p99, cv);
    }

    /**
     * Linear-interpolation percentile over an already-sorted list.
     *
     * @param sorted ascending values, non-empty
     * @param p      percentile in [0, 100]
     */
    private static double percentile(List<Double> sorted, double p) {
        int n = sorted.size();
        if (n == 1) {
            return sorted.get(0);
        }
        double rank = (p / 100d) * (n - 1);
        int lo = (int) Math.floor(rank);
        int hi = (int) Math.ceil(rank);
        if (lo == hi) {
            return sorted.get(lo);
        }
        double frac = rank - lo;
        return sorted.get(lo) + (sorted.get(hi) - sorted.get(lo)) * frac;
    }

    public int getCount() {
        return count;
    }

    public double getSum() {
        return sum;
    }

    public double getMean() {
        return mean;
    }

    public double getMedian() {
        return median;
    }

    public double getStandardDeviation() {
        return standardDeviation;
    }

    public double getMin() {
        return min;
    }

    public double getMax() {
        return max;
    }

    public double getPercentile95() {
        return percentile95;
    }

    public double getPercentile99() {
        return percentile99;
    }

    public double getCoefficientOfVariation() {
        return coefficientOfVariation;
    }
}
