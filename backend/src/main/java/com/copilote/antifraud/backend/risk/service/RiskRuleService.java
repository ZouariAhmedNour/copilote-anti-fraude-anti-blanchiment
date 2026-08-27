package com.copilote.antifraud.backend.risk.service;

import com.copilote.antifraud.backend.risk.dto.request.RiskRuleRequestDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskRuleResponseDto;

import java.util.List;

/**
 * Administration of the rule catalogue (report section 8: weights configurable
 * in database, no redeploy).
 *
 * <p>Invariant enforced here: at most one ACTIVE rule per type, so the score of
 * a transaction is never ambiguous.</p>
 */
public interface RiskRuleService {

    /**
     * Lists the catalogue.
     *
     * @param activeOnly true to keep only the rules the engine applies
     */
    List<RiskRuleResponseDto> getRules(boolean activeOnly);

    RiskRuleResponseDto getRule(Long id);

    RiskRuleResponseDto createRule(RiskRuleRequestDto request);

    RiskRuleResponseDto updateRule(Long id, RiskRuleRequestDto request);

    /** Deletes a rule; existing factors keep their audit trail. */
    void deleteRule(Long id);
}
