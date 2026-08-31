package com.copilote.antifraud.backend.risk.repository;

import com.copilote.antifraud.backend.risk.entity.RiskAssessment;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/** Access to persisted scoring results. */
public interface RiskAssessmentRepository extends JpaRepository<RiskAssessment, Long> {

    /** Existing assessment of a transaction: the hook that makes re-evaluation idempotent. */
    Optional<RiskAssessment> findByTransactionId(Long transactionId);

    /** A client's assessments, most recent first. */
    List<RiskAssessment> findByClientIdOrderByEvaluatedAtDesc(Long clientId);

    /**
     * Supervision queue: everything that raised an alert, worst first.
     *
     * <p>{@code Pageable} plutot qu'une liste nue : la file peut grossir sans
     * limite et l'appelant ne veut jamais tout. Sert l'index partiel
     * {@code idx_risk_assessment_alert}, qui ne couvre que les lignes en alerte
     * et reste donc minuscule.</p>
     */
    List<RiskAssessment> findByAlertTriggeredTrueOrderByTotalScoreDescEvaluatedAtDesc(Pageable pageable);

    /** Filtered supervision queue, when a supervisor only wants the top levels. */
    List<RiskAssessment> findByRiskLevelInOrderByTotalScoreDesc(List<RiskLevel> levels);
}