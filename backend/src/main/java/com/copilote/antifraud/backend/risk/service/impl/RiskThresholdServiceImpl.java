package com.copilote.antifraud.backend.risk.service.impl;

import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.risk.config.RiskProperties;
import com.copilote.antifraud.backend.risk.dto.request.RiskLevelThresholdRequestDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskLevelThresholdResponseDto;
import com.copilote.antifraud.backend.risk.entity.RiskLevelThreshold;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import com.copilote.antifraud.backend.risk.exception.RiskConfigurationException;
import com.copilote.antifraud.backend.risk.repository.RiskLevelThresholdRepository;
import com.copilote.antifraud.backend.risk.service.RiskThresholdService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Implementation of {@link RiskThresholdService}.
 *
 * <p>Validation on update refuses inverted bounds and any overlap with another
 * range, so a score can never match two levels at once.</p>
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
        thresholdRepository.findAllByOrderByMinScoreAsc().stream()
                .filter(other -> !other.getId().equals(id))
                .filter(other -> request.getMinScore() <= other.getMaxScore()
                        && other.getMinScore() <= request.getMaxScore())
                .findFirst()
                .ifPresent(other -> {
                    throw new RiskConfigurationException("La plage [" + request.getMinScore() + ", "
                            + request.getMaxScore() + "] chevauche celle du niveau " + other.getLevel()
                            + " [" + other.getMinScore() + ", " + other.getMaxScore() + "]");
                });

        threshold.setMinScore(request.getMinScore());
        threshold.setMaxScore(request.getMaxScore());
        RiskLevelThreshold saved = thresholdRepository.save(threshold);
        log.info("Seuil {} mis a jour : [{}, {}]", saved.getLevel(), saved.getMinScore(), saved.getMaxScore());
        return toResponseDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public RiskLevel classify(int score) {
        return thresholdRepository.findAllByOrderByMinScoreAsc().stream()
                .filter(threshold -> threshold.contains(score))
                .map(RiskLevelThreshold::getLevel)
                .findFirst()
                .orElseGet(() -> {
                    RiskLevel fallback = resolveFallback();
                    log.warn("Aucun seuil ne couvre le score {} : niveau {} applique par defaut", score, fallback);
                    return fallback;
                });
    }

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
                .build();
    }
}
