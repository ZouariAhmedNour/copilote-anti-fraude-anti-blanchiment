package com.copilote.antifraud.backend.risk.repository;

import com.copilote.antifraud.backend.risk.entity.RiskFactor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/** Access to the explanation rows of an assessment. */
public interface RiskFactorRepository extends JpaRepository<RiskFactor, Long> {

    /** Factors of an assessment, highest contribution first (best for the UI). */
    List<RiskFactor> findByAssessmentIdOrderByPointsDesc(Long assessmentId);

    /** Removes the previous explanation before a re-evaluation writes a new one. */
    void deleteByAssessmentId(Long assessmentId);
}
