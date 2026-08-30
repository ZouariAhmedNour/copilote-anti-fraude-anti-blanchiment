package com.copilote.antifraud.backend.behavior.detection;

import com.copilote.antifraud.backend.behavior.config.BehaviorProperties;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorSignalDto;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileBeneficiary;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileCountry;
import com.copilote.antifraud.backend.behavior.enums.DeviationSeverity;
import com.copilote.antifraud.backend.behavior.enums.DeviationType;
import com.copilote.antifraud.backend.behavior.repository.projection.TransactionFact;
import com.copilote.antifraud.backend.behavior.stats.AmountStatistics;
import com.copilote.antifraud.backend.behavior.stats.BehaviorScoring;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/**
 * Confrontation d'une transaction a la baseline de son client.
 *
 * <p>Cette classe est le SEUL endroit ou vit la logique de detection. Elle sert
 * a la fois :</p>
 * <ul>
 *   <li>a l'analyse d'une transaction a la demande
 *       ({@code POST /analysis/transactions/{id}}) ;</li>
 *   <li>au recalcul de profil, qui evalue chaque transaction de la zone
 *       recente contre la baseline pour en deduire le statut.</li>
 * </ul>
 * <p>Une logique dupliquee entre ces deux chemins finirait immanquablement par
 * diverger : le statut affiche ne correspondrait plus aux signaux detailles.</p>
 *
 * <p>La classe est sans etat : aucune donnee d'instance, tout passe par les
 * parametres. Elle est donc naturellement sure en concurrence.</p>
 */
@Component
@RequiredArgsConstructor
public class BehaviorDeviationDetector {

    private final BehaviorProperties properties;

    /**
     * Detecte tous les ecarts d'une transaction.
     *
     * @param transaction transaction jugee
     * @param reference   baseline du client
     * @param priorDates  horodatages des autres transactions du client dans les
     *                    24 h precedant celle-ci, triees par ordre croissant.
     *                    La transaction elle-meme ne doit PAS y figurer.
     * @return les signaux, du plus grave au moins grave
     */
    public List<BehaviorSignalDto> detect(TransactionFact transaction,
                                          BehaviorReference reference,
                                          List<LocalDateTime> priorDates) {

        List<BehaviorSignalDto> signals = new ArrayList<>(6);

        addIfPresent(signals, detectAmount(transaction, reference));
        addIfPresent(signals, detectCountry(transaction, reference));
        addIfPresent(signals, detectBeneficiary(transaction, reference));
        addIfPresent(signals, detectHour(transaction, reference));
        addIfPresent(signals, detectFrequency(transaction, reference, priorDates));
        addIfPresent(signals, detectBurst(transaction, priorDates));

        signals.sort(Comparator.comparingDouble((BehaviorSignalDto s) -> s.getScore() == null ? 0d : s.getScore())
                .reversed());
        return signals;
    }

    /** Agrege les signaux en un score 0..100 et une severite globale. */
    public BehaviorScoring.Aggregate aggregate(List<BehaviorSignalDto> signals) {
        if (signals == null || signals.isEmpty()) {
            return BehaviorScoring.Aggregate.none();
        }
        List<Double> weights = new ArrayList<>(signals.size());
        for (BehaviorSignalDto signal : signals) {
            weights.add(signal.getScore());
        }
        return BehaviorScoring.aggregate(weights, properties);
    }

    // ==================================================================
    // 1. Montant
    // ==================================================================

    /**
     * Anomalie de montant, par ordre de preference methodologique :
     * <ol>
     *   <li><b>z-score robuste</b> {@code 0.6745 * (x - mediane) / MAD} —
     *       methode primaire ;</li>
     *   <li>z-score classique, si le MAD est nul ;</li>
     *   <li>ratio a la mediane, si l'ecart-type est nul aussi (tous les
     *       montants de la baseline identiques).</li>
     * </ol>
     *
     * <p>Le z-score classique etait la seule methode de la version precedente,
     * et c'est ce qui faisait passer l'attaque inapercue : l'ecart-type est
     * gonfle par les montants extremes eux-memes. Sur neuf virements a 100 DT
     * et cinq a 3000 DT presents dans la meme fenetre, l'ecart-type monte a
     * ~1400 et z(3000) tombe a 1,35 — sous n'importe quel seuil raisonnable.
     * La mediane et le MAD, eux, ne bougent pratiquement pas.</p>
     *
     * <p>Seuls les montants SUPERIEURS a la mediane sont signales : un virement
     * inhabituellement petit n'est pas un marqueur de fraude au virement (il
     * peut l'etre pour du test de carte, mais ce n'est pas le perimetre de ce
     * module).</p>
     */
    private BehaviorSignalDto detectAmount(TransactionFact transaction, BehaviorReference reference) {
        BigDecimal rawAmount = transaction.getAmount();
        if (rawAmount == null) {
            return null;
        }
        double amount = rawAmount.doubleValue();
        double median = reference.getMedian();

        if (amount <= median) {
            return null;
        }

        DeviationSeverity severity;
        String method;
        double indicator;
        double expected;
        String evidence;

        if (reference.getMad() > 0d) {
            method = "robust-z";
            expected = median;
            indicator = AmountStatistics.MAD_SCALE * (amount - median) / reference.getMad();
            severity = severityFromThresholds(indicator,
                    properties.getRobustZMedium(),
                    properties.getRobustZHigh(),
                    properties.getRobustZCritical());
            evidence = String.format(Locale.ROOT,
                    "method=robust-z;median=%.2f;mad=%.2f;z=%.2f;sample=%d",
                    median, reference.getMad(), indicator, reference.getSampleSize());

        } else if (reference.getStdDeviation() > 0d) {
            method = "z";
            expected = reference.getMean();
            indicator = (amount - reference.getMean()) / reference.getStdDeviation();
            severity = severityFromThresholds(indicator,
                    properties.getZScoreMedium(),
                    properties.getZScoreHigh(),
                    properties.getZScoreCritical());
            evidence = String.format(Locale.ROOT,
                    "method=z;mean=%.2f;stddev=%.2f;z=%.2f;sample=%d",
                    reference.getMean(), reference.getStdDeviation(), indicator, reference.getSampleSize());

        } else if (median > 0d) {
            method = "median-ratio";
            expected = median;
            indicator = amount / median;
            severity = severityFromThresholds(indicator,
                    properties.getMedianRatioMedium(),
                    properties.getMedianRatioHigh(),
                    properties.getMedianRatioCritical());
            evidence = String.format(Locale.ROOT,
                    "method=median-ratio;median=%.2f;ratio=%.2f;sample=%d",
                    median, indicator, reference.getSampleSize());

        } else {
            // Baseline sans montant exploitable : rien de fiable a dire.
            return null;
        }

        if (severity == DeviationSeverity.NONE) {
            return null;
        }

        double ratio = expected > 0d ? amount / expected : 0d;
        String message = switch (method) {
            case "robust-z" -> String.format(Locale.ROOT,
                    "Montant de %.2f contre une mediane habituelle de %.2f (z robuste = %.1f)",
                    amount, expected, indicator);
            case "z" -> String.format(Locale.ROOT,
                    "Montant de %.2f contre une moyenne habituelle de %.2f (z = %.1f)",
                    amount, expected, indicator);
            default -> String.format(Locale.ROOT,
                    "Montant de %.2f soit %.1f fois la mediane habituelle de %.2f",
                    amount, indicator, expected);
        };

        return signal(DeviationType.AMOUNT_ANOMALY, severity, message, amount, expected, ratio, evidence);
    }

    // ==================================================================
    // 2. Pays
    // ==================================================================

    /**
     * Pays de destination.
     *
     * <p>Trois cas distincts, et c'est cette gradation qui manquait :</p>
     * <ul>
     *   <li>pays <b>absent</b> de la baseline : {@code HIGH} ;</li>
     *   <li>pays <b>present mais non mature</b> (vu une ou deux fois, ou
     *       concentre sur un seul jour) : {@code MEDIUM} ;</li>
     *   <li>pays habituel : aucun signal.</li>
     * </ul>
     *
     * <p>Le second cas est celui qui reglait le bug d'auto-blanchiment : une
     * rafale de cinq virements vers la Russie sur une nuit apparait bien dans
     * les donnees, mais {@code distinctDays = 1} l'empeche d'etre "habituelle",
     * et de toute facon la zone recente n'entre jamais dans la baseline.</p>
     */
    private BehaviorSignalDto detectCountry(TransactionFact transaction, BehaviorReference reference) {
        String country = transaction.getCountry();
        if (country == null || country.isBlank()) {
            return null;
        }

        BehaviorProfileCountry entry = reference.country(country);

        if (entry == null) {
            String message = String.format(Locale.ROOT,
                    "Pays de destination « %s » jamais observe sur les %d transactions de reference",
                    country.trim(), reference.getSampleSize());
            String evidence = String.format(Locale.ROOT,
                    "country=%s;known=false;baselineCountries=%d",
                    country.trim(), reference.getCountries().size());
            return signal(DeviationType.NEW_COUNTRY, DeviationSeverity.HIGH, message,
                    null, null, null, evidence);
        }

        if (!Boolean.TRUE.equals(entry.getUsual())) {
            String message = String.format(Locale.ROOT,
                    "Pays « %s » vu %d fois sur %d jour(s) distinct(s) : pas encore une habitude",
                    entry.getCountry(), nz(entry.getOccurrenceCount()), nz(entry.getDistinctDays()));
            String evidence = String.format(Locale.ROOT,
                    "country=%s;known=true;usual=false;occurrences=%d;distinctDays=%d;share=%s",
                    entry.getCountry(), nz(entry.getOccurrenceCount()), nz(entry.getDistinctDays()),
                    entry.getShare());
            return signal(DeviationType.NEW_COUNTRY, DeviationSeverity.MEDIUM, message,
                    null, null, null, evidence);
        }

        return null;
    }

    // ==================================================================
    // 3. Beneficiaire
    // ==================================================================

    private BehaviorSignalDto detectBeneficiary(TransactionFact transaction, BehaviorReference reference) {
        Long beneficiaryId = transaction.getBeneficiaryId();
        if (beneficiaryId == null) {
            return null;
        }

        String label = transaction.getBeneficiaryName() != null
                ? transaction.getBeneficiaryName()
                : "#" + beneficiaryId;

        BehaviorProfileBeneficiary entry = reference.beneficiary(beneficiaryId);

        if (entry == null) {
            String message = String.format(Locale.ROOT,
                    "Beneficiaire « %s » jamais paye sur les %d transactions de reference",
                    label, reference.getSampleSize());
            String evidence = String.format(Locale.ROOT,
                    "beneficiaryId=%d;known=false;baselineBeneficiaries=%d",
                    beneficiaryId, reference.getBeneficiaries().size());
            return signal(DeviationType.NEW_BENEFICIARY, DeviationSeverity.HIGH, message,
                    null, null, null, evidence);
        }

        if (!Boolean.TRUE.equals(entry.getUsual())) {
            String message = String.format(Locale.ROOT,
                    "Beneficiaire « %s » paye %d fois sur %d jour(s) distinct(s) : pas encore une habitude",
                    label, nz(entry.getOccurrenceCount()), nz(entry.getDistinctDays()));
            String evidence = String.format(Locale.ROOT,
                    "beneficiaryId=%d;known=true;usual=false;occurrences=%d;distinctDays=%d;share=%s",
                    beneficiaryId, nz(entry.getOccurrenceCount()), nz(entry.getDistinctDays()), entry.getShare());
            return signal(DeviationType.NEW_BENEFICIARY, DeviationSeverity.MEDIUM, message,
                    null, null, null, evidence);
        }

        return null;
    }

    // ==================================================================
    // 4. Heure
    // ==================================================================

    /**
     * Creneau horaire, avec deux garde-fous contre le bruit :
     * <ul>
     *   <li>tolerance de {@code behavior.hour-tolerance} heures autour des
     *       creneaux habituels ;</li>
     *   <li>si le client transige deja regulierement la nuit
     *       ({@code nightShare} au-dela du seuil), une heure nocturne
     *       inhabituelle redescend en {@code LOW}.</li>
     * </ul>
     * Sans cela, une baseline de neuf transactions rendrait la majorite des
     * heures de la journee "suspectes" et le signal serait ignore par les
     * analystes — le pire sort pour une alerte.
     */
    private BehaviorSignalDto detectHour(TransactionFact transaction, BehaviorReference reference) {
        LocalDateTime date = transaction.getTransactionDate();
        if (date == null) {
            return null;
        }
        int hour = date.getHour();

        if (reference.isUsualHourWithTolerance(hour, properties.getHourTolerance())) {
            return null;
        }

        boolean night = isNightHour(hour);
        boolean nightTolerant = reference.getNightShare() >= properties.getNightTolerantShare();

        DeviationSeverity severity;
        String message;
        if (night && !nightTolerant) {
            severity = DeviationSeverity.HIGH;
            message = String.format(Locale.ROOT,
                    "Transaction a %02dh00, en pleine plage nocturne (%02dh-%02dh) alors que le client "
                            + "n'y opere jamais",
                    hour, properties.getNightHourStart(), properties.getNightHourEnd());
        } else if (night) {
            severity = DeviationSeverity.LOW;
            message = String.format(Locale.ROOT,
                    "Transaction a %02dh00 hors des creneaux habituels, mais ce client opere "
                            + "regulierement la nuit (%.0f%% de son historique)",
                    hour, reference.getNightShare() * 100d);
        } else {
            severity = DeviationSeverity.LOW;
            message = String.format(Locale.ROOT,
                    "Transaction a %02dh00, hors des creneaux habituels du client",
                    hour);
        }

        String evidence = String.format(Locale.ROOT,
                "hour=%d;night=%b;tolerance=%d;nightShare=%.4f;usualHours=%d",
                hour, night, properties.getHourTolerance(), reference.getNightShare(),
                reference.getHours().size());

        return signal(DeviationType.UNUSUAL_HOUR, severity, message,
                (double) hour, null, null, evidence);
    }

    /**
     * Gere une plage a cheval sur minuit (par exemple 22h-05h).
     *
     * <p>Publique car le service de profil s'en sert pour calculer la part
     * d'activite nocturne de la baseline : une seule definition de "la nuit"
     * pour le calcul et pour la detection.</p>
     */
    public boolean isNightHour(int hour) {
        int start = properties.getNightHourStart();
        int end = properties.getNightHourEnd();
        if (start <= end) {
            return hour >= start && hour <= end;
        }
        return hour >= start || hour <= end;
    }

    // ==================================================================
    // 5. Frequence sur 24 h
    // ==================================================================

    private BehaviorSignalDto detectFrequency(TransactionFact transaction,
                                              BehaviorReference reference,
                                              List<LocalDateTime> priorDates) {
        LocalDateTime date = transaction.getTransactionDate();
        if (date == null) {
            return null;
        }

        long observed = countBetween(priorDates, date.minusDays(1), date) + 1L;

        double expected = Math.max(
                properties.getFrequencyMinDailyCount(),
                reference.getBaselineDailyRate() * properties.getFrequencyDailyMultiplier());

        if (observed <= expected) {
            return null;
        }

        double ratio = expected > 0d ? observed / expected : 0d;
        DeviationSeverity severity;
        if (ratio >= 3d) {
            severity = DeviationSeverity.CRITICAL;
        } else if (ratio >= 2d) {
            severity = DeviationSeverity.HIGH;
        } else {
            severity = DeviationSeverity.MEDIUM;
        }

        String message = String.format(Locale.ROOT,
                "%d transactions en 24 h alors que le rythme de reference est de %.2f/jour (seuil %.1f)",
                observed, reference.getBaselineDailyRate(), expected);
        String evidence = String.format(Locale.ROOT,
                "observed24h=%d;expected=%.2f;baselineDailyRate=%.4f;multiplier=%.2f",
                observed, expected, reference.getBaselineDailyRate(), properties.getFrequencyDailyMultiplier());

        return signal(DeviationType.FREQUENCY_ANOMALY, severity, message,
                (double) observed, expected, ratio, evidence);
    }

    // ==================================================================
    // 6. Rafale
    // ==================================================================

    private BehaviorSignalDto detectBurst(TransactionFact transaction, List<LocalDateTime> priorDates) {
        LocalDateTime date = transaction.getTransactionDate();
        if (date == null) {
            return null;
        }

        int windowMinutes = properties.getBurstWindowMinutes();
        long observed = countBetween(priorDates, date.minusMinutes(windowMinutes), date) + 1L;

        if (observed < properties.getBurstMinCount()) {
            return null;
        }

        DeviationSeverity severity = observed >= 2L * properties.getBurstMinCount()
                ? DeviationSeverity.CRITICAL
                : DeviationSeverity.HIGH;

        String message = String.format(Locale.ROOT,
                "%d transactions concentrees sur %d minutes : rafale caracteristique d'une operation automatisee",
                observed, windowMinutes);
        String evidence = String.format(Locale.ROOT,
                "observedBurst=%d;windowMinutes=%d;threshold=%d",
                observed, windowMinutes, properties.getBurstMinCount());

        return signal(DeviationType.BURST_ACTIVITY, severity, message,
                (double) observed, (double) properties.getBurstMinCount(), null, evidence);
    }

    // ==================================================================
    // Utilitaires
    // ==================================================================

    /**
     * Nombre d'horodatages dans {@code ]from, to[} sur une liste TRIEE
     * croissante, par double recherche dichotomique.
     *
     * <p>Le recalcul evalue chaque transaction recente : une recherche lineaire
     * donnerait un cout quadratique sur les clients tres actifs.</p>
     */
    static long countBetween(List<LocalDateTime> sortedDates, LocalDateTime from, LocalDateTime to) {
        if (sortedDates == null || sortedDates.isEmpty()) {
            return 0L;
        }
        int lower = lowerBound(sortedDates, from);
        int upper = lowerBound(sortedDates, to);
        return Math.max(0, upper - lower);
    }

    /** Indice du premier element strictement superieur ou egal a {@code key}. */
    private static int lowerBound(List<LocalDateTime> sortedDates, LocalDateTime key) {
        int low = 0;
        int high = sortedDates.size();
        while (low < high) {
            int mid = (low + high) >>> 1;
            if (sortedDates.get(mid).isBefore(key)) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        return low;
    }

    private DeviationSeverity severityFromThresholds(double value, double medium, double high, double critical) {
        if (value >= critical) {
            return DeviationSeverity.CRITICAL;
        }
        if (value >= high) {
            return DeviationSeverity.HIGH;
        }
        if (value >= medium) {
            return DeviationSeverity.MEDIUM;
        }
        return DeviationSeverity.NONE;
    }

    private BehaviorSignalDto signal(DeviationType type, DeviationSeverity severity, String message,
                                     Double observed, Double expected, Double ratio, String evidence) {
        return BehaviorSignalDto.builder()
                .type(type)
                .severity(severity)
                .score(BehaviorScoring.weightOf(severity, properties))
                .message(message)
                .observedValue(observed)
                .expectedValue(expected)
                .deviationRatio(ratio)
                .evidence(evidence)
                .build();
    }

    private static void addIfPresent(List<BehaviorSignalDto> signals, BehaviorSignalDto signal) {
        if (signal != null) {
            signals.add(signal);
        }
    }

    private static int nz(Integer value) {
        return value == null ? 0 : value;
    }

    /** Expose la duree pour les tests unitaires du decoupage de fenetre. */
    static Duration burstWindow(BehaviorProperties properties) {
        return Duration.ofMinutes(properties.getBurstWindowMinutes());
    }
}