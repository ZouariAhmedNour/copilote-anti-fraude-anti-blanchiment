package com.copilote.antifraud.backend.risk.service.impl;

import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.risk.config.RiskProperties;
import com.copilote.antifraud.backend.risk.dto.request.RiskLevelThresholdRequestDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskLevelThresholdResponseDto;
import com.copilote.antifraud.backend.risk.entity.RiskLevelThreshold;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import com.copilote.antifraud.backend.risk.exception.RiskConfigurationException;
import com.copilote.antifraud.backend.risk.repository.RiskLevelThresholdRepository;
import com.copilote.antifraud.backend.risk.scoring.RiskClassification;
import com.copilote.antifraud.backend.risk.service.RiskThresholdService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/**
 * Implementation of {@link RiskThresholdService}.
 *
 * <p>Three invariants are enforced on update, all returning 409 with a French
 * message rather than letting an inconsistent table reach the engine:</p>
 * <ol>
 *   <li>bounds are not inverted;</li>
 *   <li>no range overlaps another, so a score never matches two levels;</li>
 *   <li>the alert-raising levels form the TOP of the scale. "MEDIUM alerts but
 *       HIGH does not" is not a tuning choice, it is a mistake — a worse score
 *       must never be treated more leniently than a better one.</li>
 * </ol>
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class RiskThresholdServiceImpl implements RiskThresholdService {

    private final RiskLevelThresholdRepository thresholdRepository;
    private final RiskProperties properties;

    @Override
    @Transactional(readOnly = true)
    public List<RiskLevelThresholdResponseDto> getThresholds() {
        return thresholdRepository.findAllByOrderByMinScoreAsc().stream()
                .map(this::toResponseDto)
                .toList();
    }

    @Override
    public RiskLevelThresholdResponseDto updateThreshold(Long id, RiskLevelThresholdRequestDto request) {
        RiskLevelThreshold threshold = thresholdRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Seuil de risque introuvable avec l'id " + id));

        if (request.getMinScore() > request.getMaxScore()) {
            throw new RiskConfigurationException("La borne inferieure (" + request.getMinScore()
                    + ") doit etre inferieure ou egale a la borne superieure (" + request.getMaxScore() + ")");
        }

        List<RiskLevelThreshold> all = thresholdRepository.findAllByOrderByMinScoreAsc();

        // Chevauchement : bornes incluses des deux cotes, donc intersection non vide
        // des que min_a <= max_b ET min_b <= max_a.
        all.stream()
                .filter(other -> !other.getId().equals(id))
                .filter(other -> request.getMinScore() <= other.getMaxScore()
                        && other.getMinScore() <= request.getMaxScore())
                .findFirst()
                .ifPresent(other -> {
                    throw new RiskConfigurationException("La plage [" + request.getMinScore() + ", "
                            + request.getMaxScore() + "] chevauche celle du niveau " + other.getLevel()
                            + " [" + other.getMinScore() + ", " + other.getMaxScore() + "]");
                });

        // `alertTrigger` absent du payload : on conserve la valeur en place, pour
        // qu'un PUT qui ne visait que les bornes ne desactive pas les alertes.
        boolean alertTrigger = request.getAlertTrigger() == null
                ? Boolean.TRUE.equals(threshold.getAlertTrigger())
                : request.getAlertTrigger();

        // Validation sur la projection APRES modification, construite en memoire :
        // aucune dependance a l'ordre de flush d'Hibernate.
        validateAlertContinuity(projectUpdate(all, id, request.getMinScore(), request.getMaxScore(), alertTrigger));

        threshold.setMinScore(request.getMinScore());
        threshold.setMaxScore(request.getMaxScore());
        threshold.setAlertTrigger(alertTrigger);

        RiskLevelThreshold saved = thresholdRepository.save(threshold);
        log.info("Seuil {} mis a jour : [{}, {}], alerte {}",
                saved.getLevel(), saved.getMinScore(), saved.getMaxScore(),
                Boolean.TRUE.equals(saved.getAlertTrigger()) ? "activee" : "desactivee");
        return toResponseDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public RiskClassification classify(int score) {
        return thresholdRepository.findAllByOrderByMinScoreAsc().stream()
                .filter(threshold -> threshold.contains(score))
                .findFirst()
                .map(threshold -> RiskClassification.of(
                        threshold.getLevel(),
                        Boolean.TRUE.equals(threshold.getAlertTrigger())))
                .orElseGet(() -> {
                    RiskLevel fallback = resolveFallback();
                    log.warn("Aucun seuil ne couvre le score {} : niveau {} applique par defaut, alerte forcee",
                            score, fallback);
                    return RiskClassification.fallbackTo(fallback);
                });
    }

    // ------------------------------------------------------------------
    // Invariants
    // ------------------------------------------------------------------

    /**
     * Vue de la table telle qu'elle sera APRES la modification demandee.
     * Triee par borne inferieure croissante, comme la lecture d'origine.
     */
    private List<Projected> projectUpdate(List<RiskLevelThreshold> all, Long editedId,
                                          int newMin, int newMax, boolean newAlert) {
        List<Projected> projected = new ArrayList<>(all.size());
        for (RiskLevelThreshold t : all) {
            if (t.getId().equals(editedId)) {
                projected.add(new Projected(t.getLevel(), newMin, newAlert));
            } else {
                projected.add(new Projected(t.getLevel(), t.getMinScore(), Boolean.TRUE.equals(t.getAlertTrigger())));
            }
        }
        projected.sort((a, b) -> Integer.compare(a.minScore(), b.minScore()));
        return projected;
    }

    /**
     * Les niveaux declencheurs doivent former un suffixe de l'echelle : des qu'un
     * niveau alerte, tous les niveaux superieurs doivent alerter aussi.
     */
    private void validateAlertContinuity(List<Projected> ordered) {
        boolean seenAlert = false;
        for (Projected p : ordered) {
            if (p.alertTrigger()) {
                seenAlert = true;
            } else if (seenAlert) {
                throw new RiskConfigurationException(
                        "Configuration incoherente : le niveau " + p.level()
                                + " ne declencherait pas d'alerte alors qu'un niveau INFERIEUR en declenche. "
                                + "Les niveaux declencheurs doivent former le haut de l'echelle.");
            }
        }
        if (!seenAlert) {
            log.warn("Aucun niveau ne declenche d'alerte : le moteur calculera des scores sans jamais alerter");
        }
    }

    /** Ligne de seuil reduite a ce que l'invariant a besoin de connaitre. */
    private record Projected(RiskLevel level, int minScore, boolean alertTrigger) { }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    /** Fail-safe level, configurable through {@code risk.fallback-level}. */
    private RiskLevel resolveFallback() {
        try {
            return RiskLevel.valueOf(properties.getFallbackLevel());
        } catch (IllegalArgumentException | NullPointerException ex) {
            return RiskLevel.CRITICAL;
        }
    }

    // ------------------------------------------------------------------
    // Mapping manuel (sans MapStruct / mapper)
    // ------------------------------------------------------------------

    private RiskLevelThresholdResponseDto toResponseDto(RiskLevelThreshold threshold) {
        return RiskLevelThresholdResponseDto.builder()
                .id(threshold.getId())
                .level(threshold.getLevel())
                .label(threshold.getLevel() != null ? threshold.getLevel().getLabel() : null)
                .minScore(threshold.getMinScore())
                .maxScore(threshold.getMaxScore())
                .alertTrigger(threshold.getAlertTrigger())
                .build();
    }
}