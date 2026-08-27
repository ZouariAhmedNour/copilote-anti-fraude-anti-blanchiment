package com.copilote.antifraud.backend.risk.service.impl;

import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.risk.dto.request.RiskRuleRequestDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskRuleResponseDto;
import com.copilote.antifraud.backend.risk.entity.RiskRule;
import com.copilote.antifraud.backend.risk.exception.RiskConfigurationException;
import com.copilote.antifraud.backend.risk.repository.RiskRuleRepository;
import com.copilote.antifraud.backend.risk.service.RiskRuleService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Implementation of {@link RiskRuleService}.
 *
 * <p>Guards the two invariants the engine relies on: a unique rule name, and at
 * most one ACTIVE rule per type. Both are checked here rather than in the
 * database, because "only one active per type" is a partial uniqueness that
 * PostgreSQL would express as a partial index and that must return a readable
 * error to the administrator.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class RiskRuleServiceImpl implements RiskRuleService {

    private final RiskRuleRepository ruleRepository;

    @Override
    @Transactional(readOnly = true)
    public List<RiskRuleResponseDto> getRules(boolean activeOnly) {
        List<RiskRule> rules = activeOnly
                ? ruleRepository.findByActiveTrueOrderByTypeAsc()
                : ruleRepository.findAllByOrderByTypeAscNameAsc();
        return rules.stream().map(this::toResponseDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RiskRuleResponseDto getRule(Long id) {
        return toResponseDto(findOrThrow(id));
    }

    @Override
    public RiskRuleResponseDto createRule(RiskRuleRequestDto request) {
        boolean active = request.getActive() == null || request.getActive();

        if (ruleRepository.existsByNameIgnoreCase(request.getName())) {
            throw new RiskConfigurationException("Une regle porte deja le nom '" + request.getName() + "'");
        }
        if (active && ruleRepository.existsByTypeAndActiveTrue(request.getType())) {
            throw new RiskConfigurationException(
                    "Une regle active existe deja pour le type " + request.getType()
                            + ". Desactivez-la avant d'en activer une autre.");
        }

        RiskRule rule = toEntity(request, active);
        RiskRule saved = ruleRepository.save(rule);
        log.info("Regle de risque creee : {} ({}, poids {})", saved.getName(), saved.getType(), saved.getWeight());
        return toResponseDto(saved);
    }

    @Override
    public RiskRuleResponseDto updateRule(Long id, RiskRuleRequestDto request) {
        RiskRule rule = findOrThrow(id);
        boolean active = request.getActive() == null ? Boolean.TRUE.equals(rule.getActive()) : request.getActive();

        if (ruleRepository.existsByNameIgnoreCaseAndIdNot(request.getName(), id)) {
            throw new RiskConfigurationException("Une autre regle porte deja le nom '" + request.getName() + "'");
        }
        if (active && ruleRepository.existsByTypeAndActiveTrueAndIdNot(request.getType(), id)) {
            throw new RiskConfigurationException(
                    "Une autre regle active existe deja pour le type " + request.getType());
        }

        updateEntityFromDto(rule, request, active);
        RiskRule saved = ruleRepository.save(rule);
        log.info("Regle de risque {} mise a jour : poids {}, active {}", saved.getId(), saved.getWeight(), saved.getActive());
        return toResponseDto(saved);
    }

    @Override
    public void deleteRule(Long id) {
        RiskRule rule = findOrThrow(id);
        ruleRepository.delete(rule);
        log.info("Regle de risque supprimee : {} ({})", rule.getName(), rule.getType());
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private RiskRule findOrThrow(Long id) {
        return ruleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Regle de risque introuvable avec l'id " + id));
    }

    // ------------------------------------------------------------------
    // Mapping manuel (sans MapStruct / mapper)
    // ------------------------------------------------------------------

    private RiskRule toEntity(RiskRuleRequestDto request, boolean active) {
        return RiskRule.builder()
                .name(request.getName().trim())
                .type(request.getType())
                .weight(request.getWeight())
                .parameters(normalize(request.getParameters()))
                .severity(request.getSeverity())
                .active(active)
                .build();
    }

    private void updateEntityFromDto(RiskRule rule, RiskRuleRequestDto request, boolean active) {
        rule.setName(request.getName().trim());
        rule.setType(request.getType());
        rule.setWeight(request.getWeight());
        rule.setParameters(normalize(request.getParameters()));
        rule.setSeverity(request.getSeverity());
        rule.setActive(active);
    }

    private RiskRuleResponseDto toResponseDto(RiskRule rule) {
        return RiskRuleResponseDto.builder()
                .id(rule.getId())
                .name(rule.getName())
                .type(rule.getType())
                .weight(rule.getWeight())
                .parameters(rule.getParameters())
                .severity(rule.getSeverity())
                .active(rule.getActive())
                .createdAt(rule.getCreatedAt())
                .updatedAt(rule.getUpdatedAt())
                .build();
    }

    /** Blank parameters are stored as null to keep the column meaningful. */
    private String normalize(String parameters) {
        if (parameters == null || parameters.isBlank()) {
            return null;
        }
        return parameters.trim();
    }
}
