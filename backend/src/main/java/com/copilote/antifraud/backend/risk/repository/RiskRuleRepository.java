package com.copilote.antifraud.backend.risk.repository;

import com.copilote.antifraud.backend.risk.entity.RiskRule;
import com.copilote.antifraud.backend.risk.enums.RiskRuleType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/** Access to the configurable rules of the engine. */
public interface RiskRuleRepository extends JpaRepository<RiskRule, Long> {

    /** Rules the engine may apply, ordered for a stable factor order. */
    List<RiskRule> findByActiveTrueOrderByTypeAsc();

    List<RiskRule> findAllByOrderByTypeAscNameAsc();

    /** The single active rule for a type, if the invariant holds. */
    Optional<RiskRule> findByTypeAndActiveTrue(RiskRuleType type);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    boolean existsByTypeAndActiveTrue(RiskRuleType type);

    boolean existsByTypeAndActiveTrueAndIdNot(RiskRuleType type, Long id);
}
