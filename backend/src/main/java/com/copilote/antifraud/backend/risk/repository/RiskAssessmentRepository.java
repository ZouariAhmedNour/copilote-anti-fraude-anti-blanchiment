package com.copilote.antifraud.backend.risk.repository;

import com.copilote.antifraud.backend.risk.entity.RiskAssessment;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/** Access to persisted scoring results. */
public interface RiskAssessmentRepository extends JpaRepository<RiskAssessment, Long> {

    /** Existing assessment of a transaction: the hook that makes re-evaluation idempotent. */
    Optional<RiskAssessment> findByTransactionId(Long transactionId);

    /** A client's assessments, most recent first. */
    List<RiskAssessment> findByClientIdOrderByEvaluatedAtDesc(Long clientId);

    /** Supervision queue: everything at or above a given level. */
    List<RiskAssessment> findByRiskLevelInOrderByTotalScoreDesc(List<RiskLevel> levels);
}
