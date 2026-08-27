package com.copilote.antifraud.backend.behavior.service.impl;

import com.copilote.antifraud.backend.behavior.config.BehaviorProperties;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorProfileResponseDto;
import com.copilote.antifraud.backend.behavior.dto.response.UsualBeneficiaryDto;
import com.copilote.antifraud.backend.behavior.dto.response.UsualCountryDto;
import com.copilote.antifraud.backend.behavior.dto.response.UsualHourDto;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileBeneficiary;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileCountry;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileHour;
import com.copilote.antifraud.backend.behavior.entity.ClientBehaviorProfile;
import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import com.copilote.antifraud.backend.behavior.exception.ProfileNotAvailableException;
import com.copilote.antifraud.backend.behavior.repository.*;
import com.copilote.antifraud.backend.behavior.service.BehaviorProfileService;
import com.copilote.antifraud.backend.behavior.stats.AmountStatistics;
import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.client.models.Client;
import com.copilote.antifraud.backend.client.repository.ClientRepository;
import com.copilote.antifraud.backend.transaction.entity.Transaction;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Full-recompute implementation of {@link BehaviorProfileService}.
 *
 * <p>Rebuilding is idempotent: the profile row is upserted and the three habit
 * tables are entirely replaced from the settled transaction history over the
 * sliding window.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BehaviorProfileServiceImpl implements BehaviorProfileService {

    /** Only settled transactions describe real behavior. */
    private static final com.copilote.antifraud.backend.transaction.enums.TransactionStatus HISTORY_STATUS = com.copilote.antifraud.backend.transaction.enums.TransactionStatus.COMPLETED;

    private final ClientBehaviorProfileRepository profileRepository;
    private final BehaviorProfileCountryRepository countryRepository;
    private final BehaviorProfileBeneficiaryRepository beneficiaryRepository;
    private final BehaviorProfileHourRepository hourRepository;
    private final BehaviorTransactionRepository behaviorTransactionRepository;
    private final ClientRepository clientRepository;
    private final BehaviorProperties properties;

    // ------------------------------------------------------------------
    // Rebuild
    // ------------------------------------------------------------------

    @Override
    public BehaviorProfileResponseDto rebuildProfile(Long clientId, Integer windowDaysOverride) {
        Client client = clientRepository.findById(clientId)
                .orElseThrow(() -> new ResourceNotFoundException("Client introuvable avec l'id " + clientId));

        int windowDays = (windowDaysOverride != null && windowDaysOverride > 0)
                ? windowDaysOverride
                : properties.getWindowDays();

        LocalDateTime end = LocalDateTime.now();
        LocalDateTime start = end.minusDays(windowDays);

        List<Transaction> history =
                behaviorTransactionRepository.findClientHistory(clientId, HISTORY_STATUS, start, end);

        ClientBehaviorProfile profile = profileRepository.findByClientId(clientId)
                .orElseGet(ClientBehaviorProfile::new);
        profile.setClient(client);
        profile.setWindowDays(windowDays);
        profile.setWindowStart(start);
        profile.setWindowEnd(end);
        profile.setSampleSize(history.size());
        profile.setTransactionCount(history.size());
        profile.setLastUpdated(end);

        // Not enough history: store a minimal INSUFFICIENT_DATA snapshot and clear habits.
        if (history.size() < properties.getMinSampleSize()) {
            clearStatistics(profile);
            profile.setBehaviorStatus(BehaviorStatus.INSUFFICIENT_DATA);
            profile = profileRepository.save(profile);
            replaceChildren(profile, List.of(), List.of(), List.of());
            log.info("Profil client {} : donnees insuffisantes ({} tx < {})",
                    clientId, history.size(), properties.getMinSampleSize());
            return toDto(profile, List.of(), List.of(), List.of());
        }

        // --- Amount statistics ---
        List<BigDecimal> amounts = new ArrayList<>(history.size());
        for (Transaction t : history) {
            amounts.add(t.getAmount());
        }
        AmountStatistics stats = AmountStatistics.of(amounts);
        profile.setAverageAmount(scale2(stats.getMean()));
        profile.setMedianAmount(scale2(stats.getMedian()));
        profile.setStandardDeviation(scale2(stats.getStandardDeviation()));
        profile.setMinAmount(scale2(stats.getMin()));
        profile.setMaxAmount(scale2(stats.getMax()));
        profile.setPercentile95(scale2(stats.getPercentile95()));
        profile.setPercentile99(scale2(stats.getPercentile99()));
        profile.setTotalAmount(scale2(stats.getSum()));
        profile.setCoefficientVariation(scale4(stats.getCoefficientOfVariation()));

        // --- Rhythm ---
        profile.setTransactionCountMonth(scale2(history.size() * 30.0 / windowDays));
        profile.setAvgIntervalHours(scale2(averageIntervalHours(history)));
        profile.setMaxDailyCount(maxDailyCount(history));

        // --- Status ---
        double recentMean = recentMean(history, end.minusDays(30));
        double ratio = (recentMean > 0 && stats.getMean() > 0) ? recentMean / stats.getMean() : 1.0;
        profile.setBehaviorStatus(deriveStatus(stats.getCoefficientOfVariation(), ratio));

        // Persist parent first so children can reference its id.
        profile = profileRepository.save(profile);

        // --- Habits (occurrence-threshold based) ---
        int total = history.size();
        List<BehaviorProfileCountry> countries = buildCountryHabits(profile, history, total);
        List<BehaviorProfileBeneficiary> beneficiaries = buildBeneficiaryHabits(profile, history, total);
        List<BehaviorProfileHour> hours = buildHourHabits(profile, history, total);
        replaceChildren(profile, countries, beneficiaries, hours);

        log.info("Profil client {} recalcule : {} tx, statut {}",
                clientId, total, profile.getBehaviorStatus());
        return toDto(profile, countries, beneficiaries, hours);
    }

    @Override
    public int rebuildAllProfiles(Integer windowDaysOverride) {
        List<Long> clientIds = behaviorTransactionRepository.findClientIdsWithTransactions(HISTORY_STATUS);
        int rebuilt = 0;
        for (Long clientId : clientIds) {
            try {
                rebuildProfile(clientId, windowDaysOverride);
                rebuilt++;
            } catch (Exception ex) {
                // One client's failure must not abort the whole batch.
                log.error("Echec du recalcul du profil pour le client {} : {}", clientId, ex.getMessage(), ex);
            }
        }
        log.info("Recalcul global termine : {}/{} profils reconstruits", rebuilt, clientIds.size());
        return rebuilt;
    }

    // ------------------------------------------------------------------
    // Read
    // ------------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public BehaviorProfileResponseDto getProfile(Long clientId) {
        ClientBehaviorProfile profile = profileRepository.findByClientId(clientId)
                .orElseThrow(() -> new ProfileNotAvailableException(clientId));
        Long pid = profile.getId();
        return toDto(profile,
                countryRepository.findByProfileId(pid),
                beneficiaryRepository.findByProfileId(pid),
                hourRepository.findByProfileId(pid));
    }

    @Override
    @Transactional(readOnly = true)
    public BehaviorProfileResponseDto getProfileForKeycloakUser(String keycloakId) {
        Client client = clientRepository.findByKeycloakId(keycloakId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Aucun client associe a l'utilisateur authentifie"));
        return getProfile(client.getId());
    }

    // ------------------------------------------------------------------
    // Habit builders
    // ------------------------------------------------------------------

    private List<BehaviorProfileCountry> buildCountryHabits(ClientBehaviorProfile profile,
                                                            List<Transaction> history, int total) {
        Map<String, Bucket> buckets = new HashMap<>();
        for (Transaction t : history) {
            if (t.getBeneficiary() == null || t.getBeneficiary().getCountry() == null) {
                continue;
            }
            String display = t.getBeneficiary().getCountry().trim();
            String key = display.toLowerCase();
            buckets.computeIfAbsent(key, k -> new Bucket(display)).add(t.getTransactionDate());
        }
        List<BehaviorProfileCountry> rows = new ArrayList<>();
        for (Bucket b : buckets.values()) {
            rows.add(BehaviorProfileCountry.builder()
                    .profile(profile)
                    .country(b.label)
                    .occurrenceCount(b.count)
                    .share(share(b.count, total))
                    .firstSeen(b.first)
                    .lastSeen(b.last)
                    .usual(isUsual(b.count, total))
                    .build());
        }
        rows.sort(Comparator.comparingInt(BehaviorProfileCountry::getOccurrenceCount).reversed());
        return rows;
    }

    private List<BehaviorProfileBeneficiary> buildBeneficiaryHabits(ClientBehaviorProfile profile,
                                                                    List<Transaction> history, int total) {
        Map<Long, Bucket> buckets = new HashMap<>();
        for (Transaction t : history) {
            if (t.getBeneficiary() == null || t.getBeneficiary().getId() == null) {
                continue;
            }
            Long id = t.getBeneficiary().getId();
            String name = t.getBeneficiary().getFullName();
            buckets.computeIfAbsent(id, k -> new Bucket(name)).add(t.getTransactionDate());
        }
        List<BehaviorProfileBeneficiary> rows = new ArrayList<>();
        for (Map.Entry<Long, Bucket> e : buckets.entrySet()) {
            Bucket b = e.getValue();
            rows.add(BehaviorProfileBeneficiary.builder()
                    .profile(profile)
                    .beneficiaryId(e.getKey())
                    .beneficiaryName(b.label)
                    .occurrenceCount(b.count)
                    .share(share(b.count, total))
                    .firstSeen(b.first)
                    .lastSeen(b.last)
                    .usual(isUsual(b.count, total))
                    .build());
        }
        rows.sort(Comparator.comparingInt(BehaviorProfileBeneficiary::getOccurrenceCount).reversed());
        return rows;
    }

    private List<BehaviorProfileHour> buildHourHabits(ClientBehaviorProfile profile,
                                                      List<Transaction> history, int total) {
        Map<Integer, Bucket> buckets = new HashMap<>();
        for (Transaction t : history) {
            if (t.getTransactionDate() == null) {
                continue;
            }
            int hour = t.getTransactionDate().getHour();
            buckets.computeIfAbsent(hour, k -> new Bucket(String.valueOf(hour))).add(t.getTransactionDate());
        }
        List<BehaviorProfileHour> rows = new ArrayList<>();
        for (Map.Entry<Integer, Bucket> e : buckets.entrySet()) {
            Bucket b = e.getValue();
            rows.add(BehaviorProfileHour.builder()
                    .profile(profile)
                    .hourOfDay(e.getKey())
                    .occurrenceCount(b.count)
                    .share(share(b.count, total))
                    .firstSeen(b.first)
                    .lastSeen(b.last)
                    .usual(isUsual(b.count, total))
                    .build());
        }
        rows.sort(Comparator.comparingInt(BehaviorProfileHour::getHourOfDay));
        return rows;
    }

    /**
     * A value is "usual" when it reaches the occurrence threshold OR the share
     * threshold. Never on mere presence, so a single fraudulent country /
     * beneficiary cannot whitelist itself.
     */
    private boolean isUsual(int count, int total) {
        if (count >= properties.getHabitMinOccurrences()) {
            return true;
        }
        double share = total > 0 ? (double) count / total : 0d;
        return share >= properties.getHabitMinShare();
    }

    // ------------------------------------------------------------------
    // Idempotent child replacement
    // ------------------------------------------------------------------

    private void replaceChildren(ClientBehaviorProfile profile,
                                 List<BehaviorProfileCountry> countries,
                                 List<BehaviorProfileBeneficiary> beneficiaries,
                                 List<BehaviorProfileHour> hours) {
        Long pid = profile.getId();
        countryRepository.deleteByProfileId(pid);
        beneficiaryRepository.deleteByProfileId(pid);
        hourRepository.deleteByProfileId(pid);
        // Flush the deletes before re-inserting so unique (profile_id, value)
        // constraints never clash within the same transaction.
        countryRepository.flush();
        beneficiaryRepository.flush();
        hourRepository.flush();
        if (!countries.isEmpty()) {
            countryRepository.saveAll(countries);
        }
        if (!beneficiaries.isEmpty()) {
            beneficiaryRepository.saveAll(beneficiaries);
        }
        if (!hours.isEmpty()) {
            hourRepository.saveAll(hours);
        }
    }

    // ------------------------------------------------------------------
    // Metrics helpers
    // ------------------------------------------------------------------

    private void clearStatistics(ClientBehaviorProfile p) {
        p.setAverageAmount(null);
        p.setMedianAmount(null);
        p.setStandardDeviation(null);
        p.setMinAmount(null);
        p.setMaxAmount(null);
        p.setPercentile95(null);
        p.setPercentile99(null);
        p.setTotalAmount(null);
        p.setCoefficientVariation(null);
        p.setTransactionCountMonth(null);
        p.setAvgIntervalHours(null);
        p.setMaxDailyCount(null);
    }

    /** Average gap between consecutive transactions, in hours. History is asc by date. */
    private double averageIntervalHours(List<Transaction> history) {
        if (history.size() < 2) {
            return 0d;
        }
        long totalMinutes = 0L;
        LocalDateTime prev = null;
        for (Transaction t : history) {
            LocalDateTime cur = t.getTransactionDate();
            if (prev != null && cur != null) {
                totalMinutes += Math.abs(Duration.between(prev, cur).toMinutes());
            }
            prev = cur;
        }
        return (totalMinutes / 60.0) / (history.size() - 1);
    }

    private Integer maxDailyCount(List<Transaction> history) {
        Map<LocalDate, Integer> perDay = new HashMap<>();
        for (Transaction t : history) {
            if (t.getTransactionDate() == null) {
                continue;
            }
            LocalDate d = t.getTransactionDate().toLocalDate();
            perDay.merge(d, 1, Integer::sum);
        }
        return perDay.values().stream().max(Integer::compareTo).orElse(0);
    }

    private double recentMean(List<Transaction> history, LocalDateTime since) {
        double sum = 0d;
        int n = 0;
        for (Transaction t : history) {
            if (t.getTransactionDate() != null && !t.getTransactionDate().isBefore(since) && t.getAmount() != null) {
                sum += t.getAmount().doubleValue();
                n++;
            }
        }
        return n > 0 ? sum / n : 0d;
    }

    private BehaviorStatus deriveStatus(double cv, double recentToWindowRatio) {
        if (recentToWindowRatio >= properties.getChangingRatioThreshold()) {
            return BehaviorStatus.CHANGING;
        }
        if (cv <= properties.getStableCvThreshold()) {
            return BehaviorStatus.STABLE;
        }
        if (cv >= properties.getUnusualCvThreshold()) {
            return BehaviorStatus.UNUSUAL;
        }
        return BehaviorStatus.STABLE;
    }

    // ------------------------------------------------------------------
    // Numeric helpers
    // ------------------------------------------------------------------

    private BigDecimal scale2(double v) {
        return BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal scale4(double v) {
        return BigDecimal.valueOf(v).setScale(4, RoundingMode.HALF_UP);
    }

    private BigDecimal share(int count, int total) {
        if (total <= 0) {
            return BigDecimal.ZERO.setScale(4, RoundingMode.HALF_UP);
        }
        return BigDecimal.valueOf(count).divide(BigDecimal.valueOf(total), 4, RoundingMode.HALF_UP);
    }

    // ------------------------------------------------------------------
    // Mapping
    // ------------------------------------------------------------------

    private BehaviorProfileResponseDto toDto(ClientBehaviorProfile p,
                                             List<BehaviorProfileCountry> countries,
                                             List<BehaviorProfileBeneficiary> beneficiaries,
                                             List<BehaviorProfileHour> hours) {
        return BehaviorProfileResponseDto.builder()
                .id(p.getId())
                .clientId(p.getClient() != null ? p.getClient().getId() : null)
                .behaviorStatus(p.getBehaviorStatus())
                .averageAmount(p.getAverageAmount())
                .medianAmount(p.getMedianAmount())
                .standardDeviation(p.getStandardDeviation())
                .minAmount(p.getMinAmount())
                .maxAmount(p.getMaxAmount())
                .percentile95(p.getPercentile95())
                .percentile99(p.getPercentile99())
                .totalAmount(p.getTotalAmount())
                .coefficientVariation(p.getCoefficientVariation())
                .transactionCount(p.getTransactionCount())
                .transactionCountMonth(p.getTransactionCountMonth())
                .avgIntervalHours(p.getAvgIntervalHours())
                .maxDailyCount(p.getMaxDailyCount())
                .windowDays(p.getWindowDays())
                .windowStart(p.getWindowStart())
                .windowEnd(p.getWindowEnd())
                .sampleSize(p.getSampleSize())
                .lastUpdated(p.getLastUpdated())
                .usualCountries(countries.stream().map(this::toCountryDto).toList())
                .usualBeneficiaries(beneficiaries.stream().map(this::toBeneficiaryDto).toList())
                .usualHours(hours.stream().map(this::toHourDto).toList())
                .build();
    }

    private UsualCountryDto toCountryDto(BehaviorProfileCountry c) {
        return UsualCountryDto.builder()
                .country(c.getCountry())
                .occurrenceCount(c.getOccurrenceCount())
                .share(c.getShare())
                .usual(c.getUsual())
                .firstSeen(c.getFirstSeen())
                .lastSeen(c.getLastSeen())
                .build();
    }

    private UsualBeneficiaryDto toBeneficiaryDto(BehaviorProfileBeneficiary b) {
        return UsualBeneficiaryDto.builder()
                .beneficiaryId(b.getBeneficiaryId())
                .beneficiaryName(b.getBeneficiaryName())
                .occurrenceCount(b.getOccurrenceCount())
                .share(b.getShare())
                .usual(b.getUsual())
                .firstSeen(b.getFirstSeen())
                .lastSeen(b.getLastSeen())
                .build();
    }

    private UsualHourDto toHourDto(BehaviorProfileHour h) {
        return UsualHourDto.builder()
                .hour(h.getHourOfDay())
                .occurrenceCount(h.getOccurrenceCount())
                .share(h.getShare())
                .usual(h.getUsual())
                .build();
    }

    // ------------------------------------------------------------------
    // Small mutable accumulator used while grouping history
    // ------------------------------------------------------------------

    private static final class Bucket {
        private final String label;
        private int count;
        private LocalDateTime first;
        private LocalDateTime last;

        private Bucket(String label) {
            this.label = label;
        }

        private void add(LocalDateTime when) {
            count++;
            if (when == null) {
                return;
            }
            if (first == null || when.isBefore(first)) {
                first = when;
            }
            if (last == null || when.isAfter(last)) {
                last = when;
            }
        }
    }
}
