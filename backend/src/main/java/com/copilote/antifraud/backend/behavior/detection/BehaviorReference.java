package com.copilote.antifraud.backend.behavior.detection;

import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileBeneficiary;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileCountry;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileHour;
import com.copilote.antifraud.backend.behavior.entity.ClientBehaviorProfile;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Reference immuable contre laquelle une transaction est jugee : les
 * statistiques de la baseline plus les habitudes indexees pour un acces direct.
 *
 * <p>Construite une seule fois, elle est reutilisee telle quelle pour les cinq
 * detecteurs. Pendant un recalcul, elle est batie sur les habitudes qui
 * viennent d'etre calculees en memoire — donc sans aucune requete
 * supplementaire pour evaluer la zone recente.</p>
 */
@Getter
public final class BehaviorReference {

    private final Long clientId;
    private final double mean;
    private final double median;
    private final double stdDeviation;
    private final double mad;
    private final double percentile95;
    private final double maxAmount;
    private final double nightShare;
    private final int sampleSize;

    /** Nombre moyen de transactions par jour sur la baseline. */
    private final double baselineDailyRate;

    private final LocalDateTime baselineStart;
    private final LocalDateTime baselineEnd;

    /** Pays indexes en MAJUSCULES : "Russie", "russie" et "RUSSIE" sont le meme pays. */
    private final Map<String, BehaviorProfileCountry> countries;
    private final Map<Long, BehaviorProfileBeneficiary> beneficiaries;
    private final Map<Integer, BehaviorProfileHour> hours;

    private BehaviorReference(Long clientId, double mean, double median, double stdDeviation, double mad,
                              double percentile95, double maxAmount, double nightShare, int sampleSize,
                              double baselineDailyRate, LocalDateTime baselineStart, LocalDateTime baselineEnd,
                              Map<String, BehaviorProfileCountry> countries,
                              Map<Long, BehaviorProfileBeneficiary> beneficiaries,
                              Map<Integer, BehaviorProfileHour> hours) {
        this.clientId = clientId;
        this.mean = mean;
        this.median = median;
        this.stdDeviation = stdDeviation;
        this.mad = mad;
        this.percentile95 = percentile95;
        this.maxAmount = maxAmount;
        this.nightShare = nightShare;
        this.sampleSize = sampleSize;
        this.baselineDailyRate = baselineDailyRate;
        this.baselineStart = baselineStart;
        this.baselineEnd = baselineEnd;
        this.countries = Collections.unmodifiableMap(countries);
        this.beneficiaries = Collections.unmodifiableMap(beneficiaries);
        this.hours = Collections.unmodifiableMap(hours);
    }

    public static BehaviorReference of(ClientBehaviorProfile profile,
                                       List<BehaviorProfileCountry> countryList,
                                       List<BehaviorProfileBeneficiary> beneficiaryList,
                                       List<BehaviorProfileHour> hourList) {

        Map<String, BehaviorProfileCountry> countryIndex = new HashMap<>();
        if (countryList != null) {
            for (BehaviorProfileCountry entry : countryList) {
                String key = normalizeCountry(entry.getCountry());
                if (key != null) {
                    countryIndex.put(key, entry);
                }
            }
        }

        Map<Long, BehaviorProfileBeneficiary> beneficiaryIndex = new HashMap<>();
        if (beneficiaryList != null) {
            for (BehaviorProfileBeneficiary entry : beneficiaryList) {
                if (entry.getBeneficiaryId() != null) {
                    beneficiaryIndex.put(entry.getBeneficiaryId(), entry);
                }
            }
        }

        Map<Integer, BehaviorProfileHour> hourIndex = new HashMap<>();
        if (hourList != null) {
            for (BehaviorProfileHour entry : hourList) {
                if (entry.getHour() != null) {
                    hourIndex.put(entry.getHour(), entry);
                }
            }
        }

        int sampleSize = profile.getSampleSize() != null ? profile.getSampleSize() : 0;

        // Rythme de reference : transactions par jour sur la duree effective de
        // la baseline. On divise par la duree de la FENETRE, pas par le nombre
        // de jours actifs : un client qui paie 9 fois en 83 jours a un rythme de
        // 0,11/jour, pas de 1,1/jour.
        long baselineDays = 1L;
        if (profile.getBaselineStart() != null && profile.getBaselineEnd() != null) {
            long hoursSpan = java.time.Duration.between(profile.getBaselineStart(), profile.getBaselineEnd()).toHours();
            baselineDays = Math.max(1L, hoursSpan / 24L);
        }
        double dailyRate = (double) sampleSize / baselineDays;

        return new BehaviorReference(
                profile.getClient() != null ? profile.getClient().getId() : null,
                toDouble(profile.getAverageAmount()),
                toDouble(profile.getMedianAmount()),
                toDouble(profile.getStandardDeviation()),
                toDouble(profile.getMadAmount()),
                toDouble(profile.getPercentile95()),
                toDouble(profile.getMaxAmount()),
                toDouble(profile.getNightShare()),
                sampleSize,
                dailyRate,
                profile.getBaselineStart(),
                profile.getBaselineEnd(),
                countryIndex,
                beneficiaryIndex,
                hourIndex
        );
    }

    /** Entree de baseline pour ce pays, ou {@code null} s'il n'y figure pas du tout. */
    public BehaviorProfileCountry country(String country) {
        String key = normalizeCountry(country);
        return key == null ? null : countries.get(key);
    }

    public BehaviorProfileBeneficiary beneficiary(Long beneficiaryId) {
        return beneficiaryId == null ? null : beneficiaries.get(beneficiaryId);
    }

    public BehaviorProfileHour hour(Integer hour) {
        return hour == null ? null : hours.get(hour);
    }

    /**
     * Vrai si l'heure, ou une heure voisine dans la tolerance, est habituelle.
     *
     * <p>Un client qui paie a 14 h n'a rien d'anormal a 15 h. Sans cette
     * tolerance, une baseline de neuf transactions rendrait suspectes une
     * quinzaine d'heures sur vingt-quatre, et le signal perdrait tout sens.
     * Le modulo gere le passage par minuit (23 h et 0 h sont voisines).</p>
     */
    public boolean isUsualHourWithTolerance(int hourOfDay, int tolerance) {
        for (int delta = -tolerance; delta <= tolerance; delta++) {
            int candidate = ((hourOfDay + delta) % 24 + 24) % 24;
            BehaviorProfileHour entry = hours.get(candidate);
            if (entry != null && Boolean.TRUE.equals(entry.getUsual())) {
                return true;
            }
        }
        return false;
    }

    public static String normalizeCountry(String country) {
        if (country == null) {
            return null;
        }
        String trimmed = country.trim();
        return trimmed.isEmpty() ? null : trimmed.toUpperCase(Locale.ROOT);
    }

    private static double toDouble(BigDecimal value) {
        return value == null ? 0d : value.doubleValue();
    }
}