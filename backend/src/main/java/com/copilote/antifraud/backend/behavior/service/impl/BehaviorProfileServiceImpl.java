package com.copilote.antifraud.backend.behavior.service.impl;

import com.copilote.antifraud.backend.behavior.config.BehaviorProperties;
import com.copilote.antifraud.backend.behavior.detection.BehaviorDeviationDetector;
import com.copilote.antifraud.backend.behavior.detection.BehaviorReference;
import com.copilote.antifraud.backend.behavior.dto.response.*;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileBeneficiary;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileCountry;
import com.copilote.antifraud.backend.behavior.entity.BehaviorProfileHour;
import com.copilote.antifraud.backend.behavior.entity.ClientBehaviorProfile;
import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;
import com.copilote.antifraud.backend.behavior.exception.ProfileNotAvailableException;
import com.copilote.antifraud.backend.behavior.repository.*;
import com.copilote.antifraud.backend.behavior.repository.projection.BehaviorStatusCount;
import com.copilote.antifraud.backend.behavior.repository.projection.TransactionFact;
import com.copilote.antifraud.backend.behavior.service.BehaviorProfileService;
import com.copilote.antifraud.backend.behavior.stats.AmountStatistics;
import com.copilote.antifraud.backend.behavior.stats.BehaviorScoring;
import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.client.models.Client;
import com.copilote.antifraud.backend.client.repository.ClientRepository;
import com.copilote.antifraud.backend.transaction.enums.TransactionStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Recalcul complet du profil comportemental.
 *
 * <h2>Le decoupage de la fenetre, et pourquoi il change tout</h2>
 * <pre>
 *   |&lt;-------------- windowDays (90 j) --------------&gt;|
 *   |&lt;---------- BASELINE (83 j) ---------&gt;|&lt;-RECENT-&gt;|
 *   windowStart                     baselineEnd      now
 * </pre>
 * Seule la baseline alimente les statistiques et les habitudes. Les
 * {@code maturityDays} derniers jours forment la zone recente : elle est
 * confrontee a la baseline, jamais integree dedans.
 *
 * <p>Dans la version precedente, la fenetre etait unique. Une rafale
 * d'attaque tombait donc dans la reference qui devait la juger, avec deux
 * consequences mesurables :</p>
 * <ul>
 *   <li>cinq virements vers un pays inconnu franchissaient le seuil
 *       {@code habitMinOccurrences = 2} et le pays se declarait
 *       lui-meme "habituel" — auto-blanchiment ;</li>
 *   <li>les gros montants gonflaient l'ecart-type qui servait a les detecter,
 *       ecrasant le z-score sous le seuil d'alerte.</li>
 * </ul>
 * Le decalage supprime les deux d'un coup, sans regle ad hoc.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BehaviorProfileServiceImpl implements BehaviorProfileService {

    /** Seules les transactions denouees decrivent un comportement reel. */
    private static final TransactionStatus HISTORY_STATUS = TransactionStatus.COMPLETED;

    private final BehaviorProperties properties;
    private final BehaviorDeviationDetector detector;
    private final ClientRepository clientRepository;
    private final ClientBehaviorProfileRepository profileRepository;
    private final BehaviorProfileCountryRepository countryRepository;
    private final BehaviorProfileBeneficiaryRepository beneficiaryRepository;
    private final BehaviorProfileHourRepository hourRepository;
    private final BehaviorTransactionRepository transactionRepository;

    // ==================================================================
    // Recalcul
    // ==================================================================

    @Override
    @Transactional
    public BehaviorProfileResponseDto rebuildProfile(Long clientId,
                                                     Integer windowDaysOverride,
                                                     Integer maturityDaysOverride) {

        Client client = clientRepository.findById(clientId)
                .orElseThrow(() -> new ResourceNotFoundException("Client introuvable : " + clientId));

        int windowDays = windowDaysOverride != null && windowDaysOverride > 0
                ? windowDaysOverride
                : properties.getWindowDays();

        int maturityDays = maturityDaysOverride != null && maturityDaysOverride >= 0
                ? maturityDaysOverride
                : properties.getMaturityDays();

        // Une zone recente aussi large que la fenetre laisserait une baseline
        // vide : on la borne plutot que d'echouer sur une surcharge maladroite.
        if (maturityDays >= windowDays) {
            maturityDays = Math.max(0, windowDays - 1);
            log.warn("Client {} : maturityDays ramene a {} pour laisser une baseline non vide", clientId, maturityDays);
        }

        LocalDateTime windowEnd = LocalDateTime.now();
        LocalDateTime windowStart = windowEnd.minusDays(windowDays);
        LocalDateTime baselineEnd = windowEnd.minusDays(maturityDays);

        // UNE seule requete, projetee : la baseline et la zone recente sont
        // decoupees en memoire. Deux requetes parcourraient deux fois l'index.
        List<TransactionFact> facts =
                transactionRepository.findFactsInWindow(clientId, HISTORY_STATUS, windowStart, windowEnd);

        List<TransactionFact> baseline = new ArrayList<>(facts.size());
        List<TransactionFact> recent = new ArrayList<>();
        List<LocalDateTime> allDates = new ArrayList<>(facts.size());

        for (TransactionFact fact : facts) {
            LocalDateTime date = fact.getTransactionDate();
            if (date == null) {
                continue;
            }
            allDates.add(date);
            if (date.isBefore(baselineEnd)) {
                baseline.add(fact);
            } else {
                recent.add(fact);
            }
        }

        ClientBehaviorProfile profile = profileRepository.findByClientId(clientId)
                .orElseGet(() -> ClientBehaviorProfile.builder().client(client).build());

        // ---------- 1. Statistiques de montant, sur la baseline ----------
        List<BigDecimal> baselineAmounts = new ArrayList<>(baseline.size());
        for (TransactionFact fact : baseline) {
            if (fact.getAmount() != null) {
                baselineAmounts.add(fact.getAmount());
            }
        }
        AmountStatistics stats = AmountStatistics.of(baselineAmounts);

        applyAmountStatistics(profile, stats);

        // ---------- 2. Rythme et repartition, sur la baseline ----------
        applyRhythm(profile, baseline, windowDays, maturityDays);

        // ---------- 3. Metadonnees de fenetre ----------
        profile.setWindowDays(windowDays);
        profile.setMaturityDays(maturityDays);
        profile.setWindowStart(windowStart);
        profile.setWindowEnd(windowEnd);
        profile.setBaselineStart(windowStart);
        profile.setBaselineEnd(baselineEnd);
        profile.setTransactionCount(baseline.size());
        profile.setSampleSize(baseline.size());

        // ---------- 4. Habitudes, sur la baseline ----------
        Aggregation aggregation = aggregate(baseline);
        profile.setDistinctCountryCount(aggregation.countries.size());
        profile.setDistinctBeneficiaryCount(aggregation.beneficiaries.size());

        // Le profil doit exister en base avant que les lignes filles ne
        // referencent son identifiant. La cle etant en IDENTITY, ce save()
        // declenche l'INSERT tout de suite : les colonnes NOT NULL doivent donc
        // deja etre renseignees, d'ou l'affectation du compteur recent ici et
        // non seulement dans applyRecentEvaluation, plus bas.
        profile.setRecentTransactionCount(recent.size());
        profile.setBehaviorStatus(BehaviorStatus.INSUFFICIENT_DATA);
        ClientBehaviorProfile saved = profileRepository.save(profile);

        List<BehaviorProfileCountry> countries = buildCountries(saved, aggregation, baseline.size());
        List<BehaviorProfileBeneficiary> beneficiaries = buildBeneficiaries(saved, aggregation, baseline.size());
        List<BehaviorProfileHour> hours = buildHours(saved, aggregation, baseline.size());

        // ---------- 5. Zone recente jugee contre la baseline ----------
        RecentEvaluation evaluation =
                evaluateRecent(saved, countries, beneficiaries, hours, baseline.size(), recent, allDates);
        applyRecentEvaluation(saved, recent, evaluation);

        // ---------- 6. Statut ----------
        saved.setBehaviorStatus(deriveStatus(saved, stats, baseline, recent, evaluation, maturityDays));
        saved.setLastUpdated(LocalDateTime.now());

        profileRepository.save(saved);
        replaceChildren(saved.getId(), countries, beneficiaries, hours);

        log.info("Profil client {} recalcule : baseline={} tx, recent={} tx, statut={}, ecart recent max={}",
                clientId, baseline.size(), recent.size(), saved.getBehaviorStatus(),
                saved.getRecentMaxDeviationScore());

        // clientId est passe explicitement : replaceChildren vient de vider le
        // contexte de persistance (clearAutomatically), `saved` est donc detache
        // et toute navigation vers l'association LAZY `client` serait fragile.
        return toDto(saved, clientId, countries, beneficiaries, hours);
    }

    // ==================================================================
    // Lecture
    // ==================================================================

    @Override
    @Transactional(readOnly = true)
    public BehaviorProfileResponseDto getProfile(Long clientId) {
        ClientBehaviorProfile profile = profileRepository.findByClientId(clientId)
                .orElseThrow(() -> new ProfileNotAvailableException(clientId));
        return loadDto(profile);
    }

    @Override
    @Transactional(readOnly = true)
    public BehaviorProfileResponseDto getProfileForKeycloakUser(String keycloakId) {
        Client client = clientRepository.findByKeycloakId(keycloakId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Aucun client rattache a cet utilisateur Keycloak"));
        return getProfile(client.getId());
    }

    @Override
    @Transactional(readOnly = true)
    public List<BehaviorStatusCountDto> countByStatus() {
        List<BehaviorStatusCount> rows = profileRepository.countByStatus();
        List<BehaviorStatusCountDto> result = new ArrayList<>(rows.size());
        for (BehaviorStatusCount row : rows) {
            result.add(BehaviorStatusCountDto.builder()
                    .status(row.getStatus())
                    .total(row.getTotal())
                    .build());
        }
        return result;
    }

    private BehaviorProfileResponseDto loadDto(ClientBehaviorProfile profile) {
        Long profileId = profile.getId();
        // L'association est LAZY, mais lire l'identifiant sur un proxy Hibernate
        // ne declenche aucune requete : l'id est deja porte par le proxy.
        Long clientId = profile.getClient() != null ? profile.getClient().getId() : null;
        return toDto(profile, clientId,
                countryRepository.findByProfileId(profileId),
                beneficiaryRepository.findByProfileId(profileId),
                hourRepository.findByProfileId(profileId));
    }

    // ==================================================================
    // Statistiques de montant
    // ==================================================================

    private void applyAmountStatistics(ClientBehaviorProfile profile, AmountStatistics stats) {
        profile.setAverageAmount(scale2(stats.getMean()));
        profile.setMedianAmount(scale2(stats.getMedian()));
        profile.setStandardDeviation(scale2(stats.getStdDeviation()));
        profile.setMadAmount(scale2(stats.getMad()));
        profile.setMinAmount(scale2(stats.getMin()));
        profile.setMaxAmount(scale2(stats.getMax()));
        profile.setPercentile95(scale2(stats.getPercentile95()));
        profile.setPercentile99(scale2(stats.getPercentile99()));
        profile.setTotalAmount(scale2(stats.getSum()));
        profile.setCoefficientVariation(scale4(stats.getCoefficientVariation()));
    }

    // ==================================================================
    // Rythme et repartition
    // ==================================================================

    private void applyRhythm(ClientBehaviorProfile profile,
                             List<TransactionFact> baseline,
                             int windowDays,
                             int maturityDays) {

        int baselineDays = Math.max(1, windowDays - maturityDays);

        // Extrapolation sur 30 jours : le nom du champ parle de "mois", la
        // baseline dure 83 jours. Sans mise a l'echelle, la valeur affichee
        // n'aurait aucun sens.
        double monthly = baseline.isEmpty() ? 0d : (double) baseline.size() * 30d / baselineDays;
        profile.setTransactionCountMonth(scale2(monthly));

        profile.setAvgIntervalHours(scale2(averageIntervalHours(baseline)));

        Map<LocalDate, Integer> perDay = new HashMap<>();
        int nightCount = 0;
        int weekendCount = 0;

        for (TransactionFact fact : baseline) {
            LocalDateTime date = fact.getTransactionDate();
            if (date == null) {
                continue;
            }
            perDay.merge(date.toLocalDate(), 1, Integer::sum);
            if (detector.isNightHour(date.getHour())) {
                nightCount++;
            }
            DayOfWeek day = date.getDayOfWeek();
            if (day == DayOfWeek.SATURDAY || day == DayOfWeek.SUNDAY) {
                weekendCount++;
            }
        }

        int maxDaily = 0;
        for (Integer count : perDay.values()) {
            if (count > maxDaily) {
                maxDaily = count;
            }
        }
        profile.setMaxDailyCount(maxDaily);
        profile.setObservedDays(perDay.size());
        profile.setNightShare(scale4(share(nightCount, baseline.size())));
        profile.setWeekendShare(scale4(share(weekendCount, baseline.size())));
    }

    private double averageIntervalHours(List<TransactionFact> ordered) {
        if (ordered.size() < 2) {
            return 0d;
        }
        long totalMinutes = 0L;
        int intervals = 0;
        for (int i = 1; i < ordered.size(); i++) {
            LocalDateTime previous = ordered.get(i - 1).getTransactionDate();
            LocalDateTime current = ordered.get(i).getTransactionDate();
            if (previous == null || current == null) {
                continue;
            }
            totalMinutes += Duration.between(previous, current).toMinutes();
            intervals++;
        }
        return intervals == 0 ? 0d : (totalMinutes / (double) intervals) / 60d;
    }

    // ==================================================================
    // Habitudes : agregation puis maturation
    // ==================================================================

    /** Accumulateur d'occurrences pour une valeur observee (pays, beneficiaire, heure). */
    private static final class Bucket {
        private final String label;
        private int count;
        private BigDecimal total = BigDecimal.ZERO;
        private final Set<LocalDate> days = new HashSet<>();
        private LocalDateTime first;
        private LocalDateTime last;

        private Bucket(String label) {
            this.label = label;
        }

        private void add(LocalDateTime date, BigDecimal amount) {
            count++;
            if (amount != null) {
                total = total.add(amount);
            }
            if (date == null) {
                return;
            }
            days.add(date.toLocalDate());
            if (first == null || date.isBefore(first)) {
                first = date;
            }
            if (last == null || date.isAfter(last)) {
                last = date;
            }
        }
    }

    private static final class Aggregation {
        private final Map<String, Bucket> countries = new LinkedHashMap<>();
        private final Map<Long, Bucket> beneficiaries = new LinkedHashMap<>();
        private final Map<Integer, Bucket> hours = new LinkedHashMap<>();
    }

    private Aggregation aggregate(List<TransactionFact> baseline) {
        Aggregation aggregation = new Aggregation();

        for (TransactionFact fact : baseline) {
            LocalDateTime date = fact.getTransactionDate();
            BigDecimal amount = fact.getAmount();

            String countryKey = BehaviorReference.normalizeCountry(fact.getCountry());
            if (countryKey != null) {
                aggregation.countries
                        .computeIfAbsent(countryKey, key -> new Bucket(fact.getCountry().trim()))
                        .add(date, amount);
            }

            Long beneficiaryId = fact.getBeneficiaryId();
            if (beneficiaryId != null) {
                aggregation.beneficiaries
                        .computeIfAbsent(beneficiaryId, key -> new Bucket(fact.getBeneficiaryName()))
                        .add(date, amount);
            }

            if (date != null) {
                int hour = date.getHour();
                aggregation.hours
                        .computeIfAbsent(hour, key -> new Bucket(String.valueOf(hour)))
                        .add(date, amount);
            }
        }
        return aggregation;
    }

    /**
     * Maturation d'une habitude.
     *
     * <p>Une valeur n'est "habituelle" que si les TROIS conditions sont
     * reunies :</p>
     * <ol>
     *   <li>assez d'occurrences ({@code habitMinOccurrences}) ;</li>
     *   <li>etalees sur assez de jours calendaires distincts
     *       ({@code habitMinDistinctDays}) ;</li>
     *   <li>et une part significative du volume ({@code habitMinShare}), sauf
     *       si les occurrences sont deja tres nombreuses
     *       ({@code habitStrongOccurrences}) — porte de sortie pour les clients
     *       tres diversifies, chez qui chaque destinataire recurrent pese
     *       mecaniquement peu.</li>
     * </ol>
     *
     * <p>L'ancienne version utilisait un OU entre le compte et la part, avec un
     * seuil de deux occurrences. Cinq virements d'attaque satisfaisaient donc
     * les deux branches a la fois. Le critere de jours distincts est celui qui
     * ferme definitivement la porte : une rafale sur une seule nuit vaut un
     * jour distinct, quel que soit le nombre de virements.</p>
     */
    private boolean isUsual(Bucket bucket, int baselineSize) {
        if (bucket.count < properties.getHabitMinOccurrences()) {
            return false;
        }
        if (bucket.days.size() < properties.getHabitMinDistinctDays()) {
            return false;
        }
        if (bucket.count >= properties.getHabitStrongOccurrences()) {
            return true;
        }
        return share(bucket.count, baselineSize) >= properties.getHabitMinShare();
    }

    private List<BehaviorProfileCountry> buildCountries(ClientBehaviorProfile profile,
                                                        Aggregation aggregation,
                                                        int baselineSize) {
        List<BehaviorProfileCountry> result = new ArrayList<>(aggregation.countries.size());
        for (Bucket bucket : aggregation.countries.values()) {
            result.add(BehaviorProfileCountry.builder()
                    .profile(profile)
                    .country(bucket.label)
                    .occurrenceCount(bucket.count)
                    .distinctDays(bucket.days.size())
                    .share(scale4(share(bucket.count, baselineSize)))
                    .firstSeen(bucket.first)
                    .lastSeen(bucket.last)
                    .usual(isUsual(bucket, baselineSize))
                    .build());
        }
        return result;
    }

    private List<BehaviorProfileBeneficiary> buildBeneficiaries(ClientBehaviorProfile profile,
                                                                Aggregation aggregation,
                                                                int baselineSize) {
        List<BehaviorProfileBeneficiary> result = new ArrayList<>(aggregation.beneficiaries.size());
        for (Map.Entry<Long, Bucket> entry : aggregation.beneficiaries.entrySet()) {
            Bucket bucket = entry.getValue();
            result.add(BehaviorProfileBeneficiary.builder()
                    .profile(profile)
                    .beneficiaryId(entry.getKey())
                    .beneficiaryName(bucket.label)
                    .occurrenceCount(bucket.count)
                    .distinctDays(bucket.days.size())
                    .share(scale4(share(bucket.count, baselineSize)))
                    .totalAmount(bucket.total.setScale(2, RoundingMode.HALF_UP))
                    .firstSeen(bucket.first)
                    .lastSeen(bucket.last)
                    .usual(isUsual(bucket, baselineSize))
                    .build());
        }
        return result;
    }

    private List<BehaviorProfileHour> buildHours(ClientBehaviorProfile profile,
                                                 Aggregation aggregation,
                                                 int baselineSize) {
        List<BehaviorProfileHour> result = new ArrayList<>(aggregation.hours.size());
        for (Map.Entry<Integer, Bucket> entry : aggregation.hours.entrySet()) {
            Bucket bucket = entry.getValue();
            result.add(BehaviorProfileHour.builder()
                    .profile(profile)
                    .hour(entry.getKey())
                    .occurrenceCount(bucket.count)
                    .distinctDays(bucket.days.size())
                    .share(scale4(share(bucket.count, baselineSize)))
                    .firstSeen(bucket.first)
                    .lastSeen(bucket.last)
                    .usual(isUsual(bucket, baselineSize))
                    .build());
        }
        return result;
    }

    // ==================================================================
    // Zone recente
    // ==================================================================

    private static final class RecentEvaluation {
        private double maxScore;
        private Long topTransactionId;
    }

    /**
     * Confronte chaque transaction recente a la baseline qui vient d'etre
     * calculee, et retient l'ecart le plus fort.
     *
     * <p>Aucune requete supplementaire : la reference est batie sur les
     * habitudes deja en memoire, et les compteurs de frequence et de rafale
     * sont derives de la liste des horodatages de la fenetre par recherche
     * dichotomique.</p>
     *
     * <p>Pour la i-eme transaction recente, on ne transmet au detecteur que le
     * prefixe {@code allDates[0 .. baselineSize + i[} : exactement les
     * operations qui la precedent, elle-meme exclue. Un {@code subList} est une
     * vue, pas une copie — le cout reste nul, et deux transactions portant
     * rigoureusement le meme horodatage restent comptees separement, ce que ne
     * permettrait pas un filtrage par date.</p>
     */
    private RecentEvaluation evaluateRecent(ClientBehaviorProfile profile,
                                            List<BehaviorProfileCountry> countries,
                                            List<BehaviorProfileBeneficiary> beneficiaries,
                                            List<BehaviorProfileHour> hours,
                                            int baselineSize,
                                            List<TransactionFact> recent,
                                            List<LocalDateTime> allDates) {

        RecentEvaluation evaluation = new RecentEvaluation();
        if (recent.isEmpty() || profile.getSampleSize() == null
                || profile.getSampleSize() < properties.getMinSampleSize()) {
            return evaluation;
        }

        BehaviorReference reference = BehaviorReference.of(profile, countries, beneficiaries, hours);

        for (int i = 0; i < recent.size(); i++) {
            TransactionFact fact = recent.get(i);
            List<LocalDateTime> priorDates = allDates.subList(0, Math.min(baselineSize + i, allDates.size()));

            var signals = detector.detect(fact, reference, priorDates);
            BehaviorScoring.Aggregate aggregate = detector.aggregate(signals);
            if (aggregate.getScore() > evaluation.maxScore) {
                evaluation.maxScore = aggregate.getScore();
                evaluation.topTransactionId = fact.getId();
            }
        }
        return evaluation;
    }

    private void applyRecentEvaluation(ClientBehaviorProfile profile,
                                       List<TransactionFact> recent,
                                       RecentEvaluation evaluation) {

        profile.setRecentTransactionCount(recent.size());

        double sum = 0d;
        double max = 0d;
        int counted = 0;
        for (TransactionFact fact : recent) {
            if (fact.getAmount() == null) {
                continue;
            }
            double amount = fact.getAmount().doubleValue();
            sum += amount;
            counted++;
            if (amount > max) {
                max = amount;
            }
        }

        profile.setRecentAverageAmount(counted == 0 ? null : scale2(sum / counted));
        profile.setRecentMaxAmount(counted == 0 ? null : scale2(max));
        profile.setRecentMaxDeviationScore(scale2(evaluation.maxScore));
        profile.setRecentTopTransactionId(evaluation.topTransactionId);
    }

    // ==================================================================
    // Statut
    // ==================================================================

    /**
     * Derivation du statut, par ordre de gravite DECROISSANTE.
     *
     * <p>L'ordre est le correctif central : l'ancienne version testait la
     * derive recente en premier, si bien qu'un client dont les montants etaient
     * pourtant erratiques ({@code CV = 1,23}) ressortait {@code CHANGING} parce
     * que son activite recente etait plus elevee que sa moyenne. Le libelle le
     * plus benin gagnait sur le plus grave.</p>
     *
     * <p>Autre correctif : la version precedente terminait par
     * {@code return STABLE}, ce qui etiquetait "stable" toute dispersion entre
     * {@code stableCvThreshold} et {@code unusualCvThreshold} — la moitie de
     * l'echelle. Cette zone intermediaire renvoie desormais {@code CHANGING}.</p>
     */
    private BehaviorStatus deriveStatus(ClientBehaviorProfile profile,
                                        AmountStatistics stats,
                                        List<TransactionFact> baseline,
                                        List<TransactionFact> recent,
                                        RecentEvaluation evaluation,
                                        int maturityDays) {

        if (baseline.size() < properties.getMinSampleSize()) {
            return BehaviorStatus.INSUFFICIENT_DATA;
        }

        // 1. Un ecart critique recent primes sur toute consideration de regularite.
        if (evaluation.maxScore >= properties.getHighRiskScoreThreshold()) {
            return BehaviorStatus.HIGH_RISK;
        }

        // 2. Dispersion structurelle des montants.
        if (stats.getCoefficientVariation() >= properties.getUnusualCvThreshold()) {
            return BehaviorStatus.UNUSUAL;
        }

        // 3. Derive recente, en montant ou en rythme.
        double amountRatio = ratio(recentMean(recent), stats.getMean());
        double rateRatio = ratio(
                dailyRate(recent.size(), Math.max(1, maturityDays)),
                dailyRate(baseline.size(), Math.max(1, profile.getWindowDays() - maturityDays)));

        if (amountRatio >= properties.getChangingRatioThreshold()
                || rateRatio >= properties.getChangingRatioThreshold()) {
            return BehaviorStatus.CHANGING;
        }

        // 4. Regularite confirmee.
        if (stats.getCoefficientVariation() <= properties.getStableCvThreshold()) {
            return BehaviorStatus.STABLE;
        }

        // 5. Dispersion intermediaire : ni previsible, ni franchement atypique.
        return BehaviorStatus.CHANGING;
    }

    private double recentMean(List<TransactionFact> recent) {
        double sum = 0d;
        int counted = 0;
        for (TransactionFact fact : recent) {
            if (fact.getAmount() != null) {
                sum += fact.getAmount().doubleValue();
                counted++;
            }
        }
        return counted == 0 ? 0d : sum / counted;
    }

    private double dailyRate(int count, int days) {
        return days <= 0 ? 0d : (double) count / days;
    }

    /** Ratio neutre (1.0) quand une des deux valeurs est absente : pas de derive mesurable. */
    private double ratio(double observed, double expected) {
        if (observed <= 0d || expected <= 0d) {
            return 1d;
        }
        return observed / expected;
    }

    // ==================================================================
    // Persistance des habitudes
    // ==================================================================

    /**
     * Remplacement integral des trois tables filles.
     *
     * <p>Les suppressions passent par {@code @Modifying @Query} : un seul ordre
     * SQL par table, la ou un delete derive faisait un {@code SELECT} suivi d'un
     * {@code DELETE} par ligne.</p>
     */
    private void replaceChildren(Long profileId,
                                 List<BehaviorProfileCountry> countries,
                                 List<BehaviorProfileBeneficiary> beneficiaries,
                                 List<BehaviorProfileHour> hours) {

        countryRepository.deleteAllByProfileId(profileId);
        beneficiaryRepository.deleteAllByProfileId(profileId);
        hourRepository.deleteAllByProfileId(profileId);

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

    // ==================================================================
    // Mapping
    // ==================================================================

    private BehaviorProfileResponseDto toDto(ClientBehaviorProfile profile,
                                             Long clientId,
                                             List<BehaviorProfileCountry> countries,
                                             List<BehaviorProfileBeneficiary> beneficiaries,
                                             List<BehaviorProfileHour> hours) {

        List<UsualCountryDto> countryDtos = new ArrayList<>(countries.size());
        for (BehaviorProfileCountry entity : countries) {
            countryDtos.add(UsualCountryDto.builder()
                    .country(entity.getCountry())
                    .occurrenceCount(entity.getOccurrenceCount())
                    .distinctDays(entity.getDistinctDays())
                    .share(toDouble(entity.getShare()))
                    .usual(entity.getUsual())
                    .firstSeen(entity.getFirstSeen())
                    .lastSeen(entity.getLastSeen())
                    .build());
        }

        List<UsualBeneficiaryDto> beneficiaryDtos = new ArrayList<>(beneficiaries.size());
        for (BehaviorProfileBeneficiary entity : beneficiaries) {
            beneficiaryDtos.add(UsualBeneficiaryDto.builder()
                    .beneficiaryId(entity.getBeneficiaryId())
                    .beneficiaryName(entity.getBeneficiaryName())
                    .occurrenceCount(entity.getOccurrenceCount())
                    .distinctDays(entity.getDistinctDays())
                    .share(toDouble(entity.getShare()))
                    .totalAmount(toDouble(entity.getTotalAmount()))
                    .usual(entity.getUsual())
                    .firstSeen(entity.getFirstSeen())
                    .lastSeen(entity.getLastSeen())
                    .build());
        }

        List<UsualHourDto> hourDtos = new ArrayList<>(hours.size());
        for (BehaviorProfileHour entity : hours) {
            hourDtos.add(UsualHourDto.builder()
                    .hour(entity.getHour())
                    .occurrenceCount(entity.getOccurrenceCount())
                    .distinctDays(entity.getDistinctDays())
                    .share(toDouble(entity.getShare()))
                    .usual(entity.getUsual())
                    .firstSeen(entity.getFirstSeen())
                    .lastSeen(entity.getLastSeen())
                    .build());
        }

        return BehaviorProfileResponseDto.builder()
                .id(profile.getId())
                .clientId(clientId)
                .behaviorStatus(profile.getBehaviorStatus())
                .averageAmount(profile.getAverageAmount())
                .medianAmount(profile.getMedianAmount())
                .standardDeviation(profile.getStandardDeviation())
                .madAmount(profile.getMadAmount())
                .minAmount(profile.getMinAmount())
                .maxAmount(profile.getMaxAmount())
                .percentile95(profile.getPercentile95())
                .percentile99(profile.getPercentile99())
                .totalAmount(profile.getTotalAmount())
                .coefficientVariation(profile.getCoefficientVariation())
                .transactionCount(profile.getTransactionCount())
                .transactionCountMonth(profile.getTransactionCountMonth())
                .avgIntervalHours(profile.getAvgIntervalHours())
                .maxDailyCount(profile.getMaxDailyCount())
                .observedDays(profile.getObservedDays())
                .distinctCountryCount(profile.getDistinctCountryCount())
                .distinctBeneficiaryCount(profile.getDistinctBeneficiaryCount())
                .nightShare(profile.getNightShare())
                .weekendShare(profile.getWeekendShare())
                .recentTransactionCount(profile.getRecentTransactionCount())
                .recentAverageAmount(profile.getRecentAverageAmount())
                .recentMaxAmount(profile.getRecentMaxAmount())
                .recentMaxDeviationScore(profile.getRecentMaxDeviationScore())
                .recentTopTransactionId(profile.getRecentTopTransactionId())
                .windowDays(profile.getWindowDays())
                .maturityDays(profile.getMaturityDays())
                .windowStart(profile.getWindowStart())
                .windowEnd(profile.getWindowEnd())
                .baselineStart(profile.getBaselineStart())
                .baselineEnd(profile.getBaselineEnd())
                .sampleSize(profile.getSampleSize())
                .baselineMature(profile.isBaselineMature())
                .lastUpdated(profile.getLastUpdated())
                .usualCountries(countryDtos)
                .usualBeneficiaries(beneficiaryDtos)
                .usualHours(hourDtos)
                .build();
    }

    // ==================================================================
    // Conversions
    // ==================================================================

    private static double share(int part, int total) {
        return total <= 0 ? 0d : (double) part / total;
    }

    private static BigDecimal scale2(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal scale4(double value) {
        return BigDecimal.valueOf(value).setScale(4, RoundingMode.HALF_UP);
    }

    private static Double toDouble(BigDecimal value) {
        return value == null ? null : value.doubleValue();
    }
}