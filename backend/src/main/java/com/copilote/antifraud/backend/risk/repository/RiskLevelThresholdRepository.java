package com.copilote.antifraud.backend.risk.repository;

import com.copilote.antifraud.backend.risk.entity.RiskLevelThreshold;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/** Access to the administrator-tunable score ranges. */
public interface RiskLevelThresholdRepository extends JpaRepository<RiskLevelThreshold, Long> {

    /** Ranges from the lowest to the highest, the order the classifier expects. */
    List<RiskLevelThreshold> findAllByOrderByMinScoreAsc();

    Optional<RiskLevelThreshold> findByLevel(RiskLevel level);
}