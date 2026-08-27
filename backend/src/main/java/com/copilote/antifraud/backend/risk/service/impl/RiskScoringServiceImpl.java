package com.copilote.antifraud.backend.risk.service.impl;

import com.copilote.antifraud.backend.behavior.dto.response.BehaviorAnalysisResponseDto;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorSignalDto;
import com.copilote.antifraud.backend.behavior.enums.DeviationSeverity;
import com.copilote.antifraud.backend.risk.config.RiskProperties;
import com.copilote.antifraud.backend.risk.entity.RiskFactor;
import com.copilote.antifraud.backend.risk.entity.RiskRule;
import com.copilote.antifraud.backend.risk.enums.RiskRuleType;
import com.copilote.antifraud.backend.risk.enums.RiskSeverity;
import com.copilote.antifraud.backend.risk.repository.RiskRuleRepository;
import com.copilote.antifraud.backend.risk.scoring.RiskScoringResult;
import com.copilote.antifraud.backend.risk.scoring.RuleParameters;
import com.copilote.antifraud.backend.risk.service.RiskScoringService;
import com.copilote.antifraud.backend.risk.service.RiskThresholdService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * Implementation of {@link RiskScoringService}.
 *
 * <p>Scoring formula, deliberately simple so it stays explainable:</p>
 * <pre>
 *   points(signal) = round(rule.weight * multiplier(signal.severity))
 *   total          = baseScore + sum(points)   , bounded to [minScore, maxScore]
 * </pre>
 *
 * <p>A signal with no active rule adds nothing: deactivating a rule is enough to
 * take a factor out of the score, without touching the behavior module. Every
 * applied weight and multiplier is written into the factor evidence, so a score
 * can be recomputed by hand from what is stored (report section 12).</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class RiskScoringServiceImpl implements RiskScoringService {

    private final RiskRuleRepository ruleRepository;
    private final RiskThresholdService thresholdService;
    private final RiskProperties properties;

    @Override
    public RiskScoringResult score(BehaviorAnalysisResponseDto analysis) {
        Map<RiskRuleType, RiskRule> activeRules = loadActiveRules();

        int baseScore = resolveBaseScore(activeRules);
        List<RiskFactor> factors = new ArrayList<>();

        RiskRule baseRule = activeRules.get(RiskRuleType.BASE_SCORE);
        if (baseRule != null && baseScore > 0) {
            factors.add(RiskFactor.builder()
                    .ruleId(baseRule.getId())
                    .type(RiskRuleType.BASE_SCORE)
                    .description("Score de base applique a toute transaction evaluee")
                    .points(baseScore)
                    .evidence("rule=" + baseRule.getName() + ";weight=" + baseRule.getWeight())
                    .severity(baseRule.getSeverity())
                    .build());
        }

        int total = baseScore;
        List<BehaviorSignalDto> signals = analysis.getSignals() != null ? analysis.getSignals() : List.of();

        for (BehaviorSignalDto signal : signals) {
            if (signal.getType() == null) {
                continue;
            }
            RiskRuleType ruleType = RiskRuleType.fromDeviation(signal.getType());
            RiskRule rule = activeRules.get(ruleType);
            if (rule == null) {
                log.debug("Signal {} ignore : aucune regle active de type {}", signal.getType(), ruleType);
                continue;
            }

            RuleParameters params = RuleParameters.parse(rule.getParameters());
            if (isBelowMinSeverity(signal.getSeverity(), params)) {
                log.debug("Signal {} ignore : gravite {} sous le minimum de la regle {}",
                        signal.getType(), signal.getSeverity(), rule.getName());
                continue;
            }

            double multiplier = multiplierFor(signal.getSeverity(), params);
            int points = (int) Math.round(rule.getWeight() * multiplier);
            total += points;

            factors.add(RiskFactor.builder()
                    .ruleId(rule.getId())
                    .type(ruleType)
                    .description(truncate(signal.getMessage(), 500))
                    .points(points)
                    .evidence(truncate(buildEvidence(signal, rule, multiplier), 1000))
                    .severity(mapSeverity(signal.getSeverity()))
                    .build());
        }

        int bounded = Math.max(properties.getMinScore(), Math.min(properties.getMaxScore(), total));
        if (bounded != total) {
            log.debug("Score {} borne a {}", total, bounded);
        }

        return RiskScoringResult.builder()
                .baseScore(baseScore)
                .totalScore(bounded)
                .riskLevel(thresholdService.classify(bounded))
                .factors(factors)
                .build();
    }

    // ------------------------------------------------------------------
    // Rules
    // ------------------------------------------------------------------

    /**
     * Active rules indexed by type. If the database ever holds two active rules
     * of the same type (invariant broken outside the service layer), the first
     * one wins and a warning is logged rather than failing the evaluation.
     */
    private Map<RiskRuleType, RiskRule> loadActiveRules() {
        Map<RiskRuleType, RiskRule> byType = new EnumMap<>(RiskRuleType.class);
        for (RiskRule rule : ruleRepository.findByActiveTrueOrderByTypeAsc()) {
            RiskRule previous = byType.putIfAbsent(rule.getType(), rule);
            if (previous != null) {
                log.warn("Plusieurs regles actives de type {} : '{}' ignoree, '{}' conservee",
                        rule.getType(), rule.getName(), previous.getName());
            }
        }
        return byType;
    }

    private int resolveBaseScore(Map<RiskRuleType, RiskRule> activeRules) {
        RiskRule base = activeRules.get(RiskRuleType.BASE_SCORE);
        return base != null && base.getWeight() != null ? base.getWeight() : 0;
    }

    // ------------------------------------------------------------------
    // Severity handling
    // ------------------------------------------------------------------

    /** Per-rule override first, global default otherwise. */
    private double multiplierFor(DeviationSeverity severity, RuleParameters params) {
        if (severity == null) {
            return params.getDouble("multiplier_medium", properties.getMultiplierMedium());
        }
        return switch (severity) {
            case CRITICAL -> params.getDouble("multiplier_critical", properties.getMultiplierCritical());
            case HIGH -> params.getDouble("multiplier_high", properties.getMultiplierHigh());
            case MEDIUM -> params.getDouble("multiplier_medium", properties.getMultiplierMedium());
            case LOW, NONE -> params.getDouble("multiplier_low", properties.getMultiplierLow());
        };
    }

    /**
     * True when the signal is weaker than the rule's {@code min_severity}.
     * Relies on the declaration order of {@link DeviationSeverity}
     * (NONE, LOW, MEDIUM, HIGH, CRITICAL).
     */
    private boolean isBelowMinSeverity(DeviationSeverity severity, RuleParameters params) {
        DeviationSeverity min = params.getMinSeverity();
        if (min == null) {
            return false;
        }
        DeviationSeverity actual = severity != null ? severity : DeviationSeverity.NONE;
        return actual.ordinal() < min.ordinal();
    }

    private RiskSeverity mapSeverity(DeviationSeverity severity) {
        if (severity == null) {
            return RiskSeverity.MEDIUM;
        }
        return switch (severity) {
            case CRITICAL -> RiskSeverity.CRITICAL;
            case HIGH -> RiskSeverity.HIGH;
            case MEDIUM -> RiskSeverity.MEDIUM;
            case LOW, NONE -> RiskSeverity.LOW;
        };
    }

    // ------------------------------------------------------------------
    // Misc
    // ------------------------------------------------------------------

    /** Keeps the behavior evidence and appends what the rule contributed. */
    private String buildEvidence(BehaviorSignalDto signal, RiskRule rule, double multiplier) {
        StringBuilder sb = new StringBuilder();
        if (signal.getEvidence() != null && !signal.getEvidence().isBlank()) {
            sb.append(signal.getEvidence());
            if (!signal.getEvidence().endsWith(";")) {
                sb.append(';');
            }
        }
        sb.append("signal_severity=").append(signal.getSeverity())
                .append(";signal_score=").append(fmt(signal.getScore()))
                .append(";rule=").append(rule.getName())
                .append(";weight=").append(rule.getWeight())
                .append(";multiplier=").append(fmt(multiplier));
        return sb.toString();
    }

    private String fmt(double v) {
        return BigDecimal.valueOf(v).setScale(2, java.math.RoundingMode.HALF_UP).toPlainString();
    }

    private String truncate(String value, int max) {
        if (value == null) {
            return "";
        }
        return value.length() <= max ? value : value.substring(0, max - 3) + "...";
    }
}