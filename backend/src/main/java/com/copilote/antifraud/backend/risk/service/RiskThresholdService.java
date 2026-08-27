package com.copilote.antifraud.backend.risk.service;

import com.copilote.antifraud.backend.risk.dto.request.RiskLevelThresholdRequestDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskLevelThresholdResponseDto;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;

import java.util.List;

/**
 * Administration of the classification ranges, plus the classifier itself.
 */
public interface RiskThresholdService {

    /** Ranges from the lowest to the highest. */
    List<RiskLevelThresholdResponseDto> getThresholds();

    /**
     * Moves the bounds of one range.
     *
     * @param id range to edit
     * @param request new inclusive bounds
     */
    RiskLevelThresholdResponseDto updateThreshold(Long id, RiskLevelThresholdRequestDto request);

    /**
     * Maps a score to its level.
     *
     * @param score bounded total score
     * @return matching level, or the configured fallback when no range matches
     */
    RiskLevel classify(int score);
}
