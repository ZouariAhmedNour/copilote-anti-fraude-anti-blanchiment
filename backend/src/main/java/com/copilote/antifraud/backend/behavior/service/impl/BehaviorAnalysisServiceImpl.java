package com.copilote.antifraud.backend.behavior.service.impl;

import com.copilote.antifraud.backend.behavior.config.BehaviorProperties;
import com.copilote.antifraud.backend.behavior.detection.BehaviorDeviationDetector;
import com.copilote.antifraud.backend.behavior.detection.BehaviorReference;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorAnalysisResponseDto;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorSignalDto;
import com.copilote.antifraud.backend.behavior.entity.ClientBehaviorProfile;
import com.copilote.antifraud.backend.behavior.enums.DeviationSeverity;
import com.copilote.antifraud.backend.behavior.exception.ProfileNotAvailableException;
import com.copilote.antifraud.backend.behavior.repository.*;
import com.copilote.antifraud.backend.behavior.repository.projection.TransactionFact;
import com.copilote.antifraud.backend.behavior.service.BehaviorAnalysisService;
import com.copilote.antifraud.backend.behavior.stats.BehaviorScoring;
import com.copilote.antifraud.backend.transaction.enums.TransactionStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

/**
 * Analyse d'une transaction contre la baseline comportementale de son client.
 *
 * <h2>Cout : quatre requetes, quel que soit l'historique</h2>
 * <ol>
 *   <li>la transaction, en projection ;</li>
 *   <li>le profil ;</li>
 *   <li>les trois tables d'habitudes ;</li>
 *   <li>les horodatages voisins, pour la frequence et la rafale.</li>
 * </ol>
 * Aucune entite {@code Transaction} n'est materialisee, et les deux
 * {@code count(*)} de l'ancienne version sont fusionnes en une seule lecture de
 * dates exploitee deux fois en memoire.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BehaviorAnalysisServiceImpl implements BehaviorAnalysisService {

    private static final TransactionStatus HISTORY_STATUS = TransactionStatus.COMPLETED;

    private final BehaviorProperties properties;
    private final BehaviorDeviationDetector detector;
    private final ClientBehaviorProfileRepository profileRepository;
    private final BehaviorProfileCountryRepository countryRepository;
    private final BehaviorProfileBeneficiaryRepository beneficiaryRepository;
    private final BehaviorProfileHourRepository hourRepository;
    private final BehaviorTransactionRepository transactionRepository;

    @Override
    @Transactional(readOnly = true)
    public BehaviorAnalysisResponseDto analyzeTransaction(Long transactionId) {

        TransactionFact fact = transactionRepository.findFactById(transactionId)
                .orElseThrow(() -> new ProfileNotAvailableException(
                        "Transaction introuvable : " + transactionId));

        Long clientId = fact.getClientId();

        ClientBehaviorProfile profile = profileRepository.findByClientId(clientId).orElse(null);
        if (profile == null) {
            return unavailable(fact, clientId, null,
                    "Aucun profil comportemental n'a encore ete calcule pour ce client.");
        }

        Integer sampleSize = profile.getSampleSize();
        if (sampleSize == null || sampleSize < properties.getMinSampleSize()) {
            return unavailable(fact, clientId, profile, String.format(
                    "Baseline insuffisante : %d transaction(s) de reference pour un minimum de %d.",
                    sampleSize == null ? 0 : sampleSize, properties.getMinSampleSize()));
        }

        Long profileId = profile.getId();
        BehaviorReference reference = BehaviorReference.of(
                profile,
                countryRepository.findByProfileId(profileId),
                beneficiaryRepository.findByProfileId(profileId),
                hourRepository.findByProfileId(profileId));

        List<LocalDateTime> priorDates = loadPriorDates(clientId, fact);

        List<BehaviorSignalDto> signals = detector.detect(fact, reference, priorDates);
        BehaviorScoring.Aggregate aggregate = detector.aggregate(signals);

        boolean inBaseline = isInBaseline(fact, profile);
        if (inBaseline) {
            log.debug("Transaction {} anterieure a la fin de baseline ({}) : elle fait partie de sa propre reference",
                    transactionId, profile.getBaselineEnd());
        }

        return BehaviorAnalysisResponseDto.builder()
                .transactionId(fact.getId())
                .clientId(clientId)
                .profileAvailable(true)
                .behaviorStatus(profile.getBehaviorStatus())
                .deviationScore(aggregate.getScore())
                .severity(aggregate.getSeverity())
                .signals(signals)
                .baselineStart(profile.getBaselineStart())
                .baselineEnd(profile.getBaselineEnd())
                .baselineSampleSize(sampleSize)
                .transactionInBaseline(inBaseline)
                .analyzedAt(LocalDateTime.now())
                .build();
    }

    /**
     * Horodatages du client jusqu'a la transaction analysee, celle-ci exclue.
     *
     * <p>La borne basse est la plus large des deux fenetres glissantes (24 h
     * pour la frequence, quelques minutes pour la rafale) : une seule lecture
     * alimente les deux compteurs.</p>
     */
    private List<LocalDateTime> loadPriorDates(Long clientId, TransactionFact fact) {
        LocalDateTime reference = fact.getTransactionDate();
        if (reference == null) {
            return Collections.emptyList();
        }
        LocalDateTime start = reference.minusDays(1).minusMinutes(properties.getBurstWindowMinutes());
        return transactionRepository.findDatesInWindowExcluding(
                clientId, HISTORY_STATUS, start, reference, fact.getId());
    }

    /**
     * La transaction est-elle deja comprise dans la baseline qui la juge ?
     *
     * <p>Vrai uniquement pour les transactions anterieures a
     * {@code baselineEnd}, donc pour une analyse a posteriori. Le champ est
     * remonte au front pour que l'analyste sache que la comparaison est
     * legerement conservatrice — l'operation tire sa propre reference vers
     * elle. Le z-score robuste limite l'effet : mediane et MAD bougent a peine
     * quand on ajoute une valeur unique.</p>
     */
    private boolean isInBaseline(TransactionFact fact, ClientBehaviorProfile profile) {
        LocalDateTime date = fact.getTransactionDate();
        LocalDateTime baselineEnd = profile.getBaselineEnd();
        LocalDateTime baselineStart = profile.getBaselineStart();
        if (date == null || baselineEnd == null) {
            return false;
        }
        boolean afterStart = baselineStart == null || !date.isBefore(baselineStart);
        return afterStart && date.isBefore(baselineEnd);
    }

    /**
     * Reponse degradee mais exploitable : le front recoit un 200 avec
     * {@code profileAvailable = false} et une raison lisible, plutot qu'une
     * erreur a interpreter. Une baseline vide n'est pas une anomalie technique.
     */
    private BehaviorAnalysisResponseDto unavailable(TransactionFact fact,
                                                    Long clientId,
                                                    ClientBehaviorProfile profile,
                                                    String reason) {
        return BehaviorAnalysisResponseDto.builder()
                .transactionId(fact.getId())
                .clientId(clientId)
                .profileAvailable(false)
                .behaviorStatus(profile != null ? profile.getBehaviorStatus() : null)
                .deviationScore(0d)
                .severity(DeviationSeverity.NONE)
                .signals(Collections.emptyList())
                .baselineStart(profile != null ? profile.getBaselineStart() : null)
                .baselineEnd(profile != null ? profile.getBaselineEnd() : null)
                // Attention au ternaire : melanger Integer et int force le
                // deballage des DEUX branches, donc un NPE si sampleSize est nul.
                .baselineSampleSize(profile != null && profile.getSampleSize() != null
                        ? profile.getSampleSize()
                        : Integer.valueOf(0))
                .transactionInBaseline(false)
                .unavailableReason(reason)
                .analyzedAt(LocalDateTime.now())
                .build();
    }
}