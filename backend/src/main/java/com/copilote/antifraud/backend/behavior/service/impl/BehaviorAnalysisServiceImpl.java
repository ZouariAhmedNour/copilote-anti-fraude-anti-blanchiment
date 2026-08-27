package com.copilote.antifraud.backend.behavior.service.impl;

import com.copilote.antifraud.backend.behavior.config.BehaviorProperties;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorAnalysisResponseDto;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorSignalDto;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileBeneficiary;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileCountry;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileHour;
import com.copilote.antifraud.backend.behavior.entity.ClientBehaviorProfile;
import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import com.copilote.antifraud.backend.behavior.enums.DeviationSeverity;
import com.copilote.antifraud.backend.behavior.enums.DeviationType;
import com.copilote.antifraud.backend.behavior.repository.*;
import com.copilote.antifraud.backend.behavior.service.BehaviorAnalysisService;
import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.transaction.entity.Transaction;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Implementation of {@link BehaviorAnalysisService}.
 *
 * <p>Reads the stored profile (and its habit tables) plus a couple of live
 * counts around the analyzed transaction, and emits typed deviation signals.
 * Deliberately no scoring, no alert: it answers "how far from normal", not
 * "how risky".</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class BehaviorAnalysisServiceImpl implements BehaviorAnalysisService {

    private static final com.copilote.antifraud.backend.transaction.enums.TransactionStatus HISTORY_STATUS = com.copilote.antifraud.backend.transaction.enums.TransactionStatus.COMPLETED;

    private final BehaviorTransactionRepository behaviorTransactionRepository;
    private final ClientBehaviorProfileRepository profileRepository;
    private final BehaviorProfileCountryRepository countryRepository;
    private final BehaviorProfileBeneficiaryRepository beneficiaryRepository;
    private final BehaviorProfileHourRepository hourRepository;
    private final BehaviorProperties properties;

    @Override
    public BehaviorAnalysisResponseDto analyzeTransaction(Long transactionId) {
        Transaction tx = behaviorTransactionRepository.findByIdWithRelations(transactionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Transaction introuvable avec l'id " + transactionId));

        Long clientId = tx.getSourceAccount().getClient().getId();

        BehaviorAnalysisResponseDto.BehaviorAnalysisResponseDtoBuilder response = BehaviorAnalysisResponseDto.builder()
                .transactionId(transactionId)
                .clientId(clientId)
                .analyzedAt(LocalDateTime.now());

        ClientBehaviorProfile profile = profileRepository.findByClientId(clientId).orElse(null);

        // No profile at all, or not enough data yet: no signal is emitted.
        if (profile == null) {
            return response.profileAvailable(false).behaviorStatus(null).signals(List.of()).build();
        }
        if (profile.getBehaviorStatus() == BehaviorStatus.INSUFFICIENT_DATA) {
            return response.profileAvailable(true)
                    .behaviorStatus(BehaviorStatus.INSUFFICIENT_DATA)
                    .signals(List.of())
                    .build();
        }

        Long pid = profile.getId();
        List<BehaviorProfileCountry> countries = countryRepository.findByProfileId(pid);
        List<BehaviorProfileBeneficiary> beneficiaries = beneficiaryRepository.findByProfileId(pid);
        List<BehaviorProfileHour> hours = hourRepository.findByProfileId(pid);

        List<BehaviorSignalDto> signals = new ArrayList<>();
        detectAmount(tx, profile).ifPresent(signals::add);
        detectNewCountry(tx, countries).ifPresent(signals::add);
        detectNewBeneficiary(tx, beneficiaries).ifPresent(signals::add);
        detectUnusualHour(tx, hours).ifPresent(signals::add);
        detectFrequency(tx, clientId, profile).ifPresent(signals::add);
        detectBurst(tx, clientId).ifPresent(signals::add);

        return response.profileAvailable(true)
                .behaviorStatus(profile.getBehaviorStatus())
                .signals(signals)
                .build();
    }

    // ------------------------------------------------------------------
    // Detectors
    // ------------------------------------------------------------------

    /**
     * Amount anomaly. Uses the z-score when a positive standard deviation is
     * available; otherwise falls back to a median ratio so a client whose past
     * amounts were all identical (stddev = 0) never produces an infinite score.
     */
    private Optional<BehaviorSignalDto> detectAmount(Transaction tx, ClientBehaviorProfile profile) {
        if (tx.getAmount() == null || profile.getAverageAmount() == null) {
            return Optional.empty();
        }
        double amount = tx.getAmount().doubleValue();
        double mean = profile.getAverageAmount().doubleValue();
        double stddev = profile.getStandardDeviation() != null ? profile.getStandardDeviation().doubleValue() : 0d;

        if (stddev > 0d) {
            double z = (amount - mean) / stddev;
            DeviationSeverity severity = zSeverity(z);
            if (severity == DeviationSeverity.NONE) {
                return Optional.empty();
            }
            String message = String.format(Locale.FRANCE,
                    "Montant %s au-dessus de l'habituel (z-score = %s, moyenne %s)",
                    fmt(amount), fmt(z), fmt(mean));
            String evidence = "method=zscore;z_score=" + fmt(z) + ";mean=" + fmt(mean)
                    + ";stddev=" + fmt(stddev) + ";amount=" + fmt(amount);
            return Optional.of(signal(DeviationType.AMOUNT_ANOMALY, severity, z, message, evidence));
        }

        // Fallback: standard deviation is 0 (all past amounts equal).
        double median = profile.getMedianAmount() != null ? profile.getMedianAmount().doubleValue() : mean;
        if (median <= 0d) {
            return Optional.empty();
        }
        double ratio = amount / median;
        DeviationSeverity severity = ratioSeverity(ratio);
        if (severity == DeviationSeverity.NONE) {
            return Optional.empty();
        }
        String message = String.format(Locale.FRANCE,
                "Montant %s soit %sx la mediane (%s) ; ecart-type historique nul",
                fmt(amount), fmt(ratio), fmt(median));
        String evidence = "method=median_ratio;ratio=" + fmt(ratio) + ";median=" + fmt(median)
                + ";amount=" + fmt(amount);
        return Optional.of(signal(DeviationType.AMOUNT_ANOMALY, severity, ratio, message, evidence));
    }

    private Optional<BehaviorSignalDto> detectNewCountry(Transaction tx, List<BehaviorProfileCountry> countries) {
        if (tx.getBeneficiary() == null || tx.getBeneficiary().getCountry() == null) {
            return Optional.empty();
        }
        String country = tx.getBeneficiary().getCountry().trim();
        BehaviorProfileCountry match = countries.stream()
                .filter(c -> c.getCountry() != null && c.getCountry().equalsIgnoreCase(country))
                .findFirst()
                .orElse(null);

        if (match != null && Boolean.TRUE.equals(match.getUsual())) {
            return Optional.empty(); // habitual country
        }
        boolean seenBefore = match != null;
        DeviationSeverity severity = seenBefore ? DeviationSeverity.MEDIUM : DeviationSeverity.HIGH;
        double score = seenBefore ? 1.0 : 2.0;
        String message = seenBefore
                ? "Pays " + country + " rarement utilise (hors habitudes)"
                : "Nouveau pays de destination : " + country;
        String evidence = "country=" + country + ";seen_before=" + seenBefore
                + ";usual_countries=" + usualCountryLabels(countries);
        return Optional.of(signal(DeviationType.NEW_COUNTRY, severity, score, message, evidence));
    }

    private Optional<BehaviorSignalDto> detectNewBeneficiary(Transaction tx, List<BehaviorProfileBeneficiary> beneficiaries) {
        if (tx.getBeneficiary() == null || tx.getBeneficiary().getId() == null) {
            return Optional.empty();
        }
        Long beneficiaryId = tx.getBeneficiary().getId();
        String name = tx.getBeneficiary().getFullName();
        BehaviorProfileBeneficiary match = beneficiaries.stream()
                .filter(b -> beneficiaryId.equals(b.getBeneficiaryId()))
                .findFirst()
                .orElse(null);

        if (match != null && Boolean.TRUE.equals(match.getUsual())) {
            return Optional.empty(); // habitual beneficiary
        }
        boolean seenBefore = match != null;
        DeviationSeverity severity = seenBefore ? DeviationSeverity.MEDIUM : DeviationSeverity.HIGH;
        double score = seenBefore ? 1.0 : 2.0;
        String label = name != null ? name : ("#" + beneficiaryId);
        String message = seenBefore
                ? "Beneficiaire rarement utilise : " + label
                : "Nouveau beneficiaire : " + label;
        String evidence = "beneficiary_id=" + beneficiaryId + ";seen_before=" + seenBefore
                + ";usual_beneficiaries=" + usualBeneficiaryLabels(beneficiaries);
        return Optional.of(signal(DeviationType.NEW_BENEFICIARY, severity, score, message, evidence));
    }

    private Optional<BehaviorSignalDto> detectUnusualHour(Transaction tx, List<BehaviorProfileHour> hours) {
        if (tx.getTransactionDate() == null) {
            return Optional.empty();
        }
        int hour = tx.getTransactionDate().getHour();
        BehaviorProfileHour match = hours.stream()
                .filter(h -> h.getHourOfDay() != null && h.getHourOfDay() == hour)
                .findFirst()
                .orElse(null);

        if (match != null && Boolean.TRUE.equals(match.getUsual())) {
            return Optional.empty(); // habitual hour
        }
        boolean night = isNightHour(hour);
        DeviationSeverity severity = night ? DeviationSeverity.HIGH : DeviationSeverity.MEDIUM;
        double score = night ? 2.0 : 1.0;
        String message = "Transaction a " + hour + "h, hors des heures habituelles"
                + (night ? " (heure nocturne)" : "");
        String evidence = "hour=" + hour + ";night=" + night + ";usual_hours=" + usualHourLabels(hours);
        return Optional.of(signal(DeviationType.UNUSUAL_HOUR, severity, score, message, evidence));
    }

    /**
     * Frequency anomaly: number of transactions in the 24h ending at the
     * analyzed transaction, compared to the client's usual daily rhythm.
     */
    private Optional<BehaviorSignalDto> detectFrequency(Transaction tx, Long clientId, ClientBehaviorProfile profile) {
        LocalDateTime pivot = tx.getTransactionDate();
        if (pivot == null) {
            return Optional.empty();
        }
        double perDay = profile.getTransactionCountMonth() != null
                ? profile.getTransactionCountMonth().doubleValue() / 30.0
                : 0d;

        long preceding = behaviorTransactionRepository.countInWindowExcluding(
                clientId, HISTORY_STATUS, pivot.minusHours(24), pivot, tx.getId());
        long last24h = preceding + 1; // include the analyzed transaction

        double threshold = Math.max(properties.getFrequencyMinDailyCount(),
                perDay * properties.getFrequencyDailyMultiplier());
        if (last24h <= threshold) {
            return Optional.empty();
        }
        double expected = Math.max(perDay, 0.0001);
        double ratio = last24h / expected;
        DeviationSeverity severity;
        if (last24h >= threshold * 2 || ratio >= 5.0) {
            severity = DeviationSeverity.CRITICAL;
        } else if (ratio >= 3.0) {
            severity = DeviationSeverity.HIGH;
        } else {
            severity = DeviationSeverity.MEDIUM;
        }
        String message = last24h + " transactions en 24h (rythme habituel ~" + fmt(perDay) + "/jour)";
        String evidence = "last_24h=" + last24h + ";expected_daily=" + fmt(perDay)
                + ";threshold=" + fmt(threshold);
        return Optional.of(signal(DeviationType.FREQUENCY_ANOMALY, severity, last24h, message, evidence));
    }

    /**
     * Burst activity: several transactions concentrated in a very short window
     * ending at the analyzed transaction.
     */
    private Optional<BehaviorSignalDto> detectBurst(Transaction tx, Long clientId) {
        LocalDateTime pivot = tx.getTransactionDate();
        if (pivot == null) {
            return Optional.empty();
        }
        long preceding = behaviorTransactionRepository.countInWindowExcluding(
                clientId, HISTORY_STATUS, pivot.minusMinutes(properties.getBurstWindowMinutes()), pivot, tx.getId());
        long burst = preceding + 1;

        if (burst < properties.getBurstMinCount()) {
            return Optional.empty();
        }
        DeviationSeverity severity = burst >= properties.getBurstMinCount() * 2L
                ? DeviationSeverity.CRITICAL
                : DeviationSeverity.HIGH;
        String message = burst + " transactions en " + properties.getBurstWindowMinutes() + " minutes";
        String evidence = "burst_count=" + burst + ";window_minutes=" + properties.getBurstWindowMinutes();
        return Optional.of(signal(DeviationType.BURST_ACTIVITY, severity, burst, message, evidence));
    }

    // ------------------------------------------------------------------
    // Severity helpers
    // ------------------------------------------------------------------

    private DeviationSeverity zSeverity(double z) {
        if (z >= properties.getZScoreCritical()) {
            return DeviationSeverity.CRITICAL;
        }
        if (z >= properties.getZScoreHigh()) {
            return DeviationSeverity.HIGH;
        }
        if (z >= properties.getZScoreMedium()) {
            return DeviationSeverity.MEDIUM;
        }
        return DeviationSeverity.NONE;
    }

    private DeviationSeverity ratioSeverity(double ratio) {
        if (ratio >= properties.getMedianRatioCritical()) {
            return DeviationSeverity.CRITICAL;
        }
        if (ratio >= properties.getMedianRatioHigh()) {
            return DeviationSeverity.HIGH;
        }
        if (ratio >= properties.getMedianRatioMedium()) {
            return DeviationSeverity.MEDIUM;
        }
        return DeviationSeverity.NONE;
    }

    private boolean isNightHour(int hour) {
        int start = properties.getNightHourStart();
        int end = properties.getNightHourEnd();
        if (start <= end) {
            return hour >= start && hour <= end;
        }
        // wrap-around window, e.g. 22..5
        return hour >= start || hour <= end;
    }

    // ------------------------------------------------------------------
    // Evidence label helpers
    // ------------------------------------------------------------------

    private String usualCountryLabels(List<BehaviorProfileCountry> countries) {
        String joined = countries.stream()
                .filter(c -> Boolean.TRUE.equals(c.getUsual()))
                .map(BehaviorProfileCountry::getCountry)
                .collect(Collectors.joining(","));
        return joined.isEmpty() ? "aucun" : joined;
    }

    private String usualBeneficiaryLabels(List<BehaviorProfileBeneficiary> beneficiaries) {
        String joined = beneficiaries.stream()
                .filter(b -> Boolean.TRUE.equals(b.getUsual()))
                .map(b -> b.getBeneficiaryName() != null ? b.getBeneficiaryName() : ("#" + b.getBeneficiaryId()))
                .collect(Collectors.joining(","));
        return joined.isEmpty() ? "aucun" : joined;
    }

    private String usualHourLabels(List<BehaviorProfileHour> hours) {
        String joined = hours.stream()
                .filter(h -> Boolean.TRUE.equals(h.getUsual()))
                .map(h -> String.valueOf(h.getHourOfDay()))
                .collect(Collectors.joining(","));
        return joined.isEmpty() ? "aucune" : joined;
    }

    // ------------------------------------------------------------------
    // Misc
    // ------------------------------------------------------------------

    private BehaviorSignalDto signal(DeviationType type, DeviationSeverity severity,
                                     double score, String message, String evidence) {
        return BehaviorSignalDto.builder()
                .type(type)
                .severity(severity)
                .score(score)
                .message(message)
                .evidence(evidence)
                .build();
    }

    /** Machine- and human-friendly number: two decimals, dot separator. */
    private String fmt(double v) {
        return BigDecimal.valueOf(v).setScale(2, java.math.RoundingMode.HALF_UP).toPlainString();
    }
}
