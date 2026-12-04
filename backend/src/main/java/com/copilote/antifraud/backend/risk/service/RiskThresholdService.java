package com.copilote.antifraud.backend.risk.service;

import com.copilote.antifraud.backend.risk.dto.request.RiskLevelThresholdRequestDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskLevelThresholdResponseDto;
import com.copilote.antifraud.backend.risk.scoring.RiskClassification;

import java.util.List;

/**
 * Administration of the classification ranges, plus the classifier itself.
 */
public interface RiskThresholdService {

    /** Ranges from the lowest to the highest. */
    List<RiskLevelThresholdResponseDto> getThresholds();

    /**
     * Moves the bounds of one range and/or toggles its alert flag.
     *
     * @param id      range to edit
     * @param request new inclusive bounds, and optionally the alert flag
     */
    RiskLevelThresholdResponseDto updateThreshold(Long id, RiskLevelThresholdRequestDto request);

    /**
     * Maps a score to its level AND to the alert decision, in a single read.
     *
     * <p><b>Signature changed</b>: this method used to return a bare
     * {@link com.copilote.antifraud.backend.risk.enums.RiskLevel}. It now returns
     * the level and the alert flag together, because reading them separately
     * meant two passes over the threshold table and allowed them to disagree if
     * an administrator retuned it in between.</p>
     *
     * @param score bounded total score
     * @return matching level and alert flag, or the configured fail-safe fallback
     */
    RiskClassification classify(int score);
}