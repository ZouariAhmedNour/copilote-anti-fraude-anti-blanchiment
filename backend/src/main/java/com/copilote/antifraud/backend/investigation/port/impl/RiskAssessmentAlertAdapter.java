package com.copilote.antifraud.backend.investigation.port.impl;

import com.copilote.antifraud.backend.investigation.port.AlertLookupPort;
import com.copilote.antifraud.backend.investigation.port.AlertSnapshot;
import com.copilote.antifraud.backend.risk.entity.RiskAssessment;
import com.copilote.antifraud.backend.risk.repository.RiskAssessmentRepository;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Implementation PROVISOIRE du port d'alerte, adossee a {@code risk_assessment}.
 *
 * <h2>A SUPPRIMER quand le module alerte fournira la sienne</h2>
 * <p>Deux implementations de {@link AlertLookupPort} feront echouer le demarrage
 * de Spring avec une {@code NoUniqueBeanDefinitionException}. C'est
 * deliberement le comportement voulu : mieux vaut un demarrage qui refuse de se
 * faire, avec un message clair, qu'un adaptateur provisoire qui continue a
 * repondre a la place du vrai module pendant six mois sans que personne ne s'en
 * apercoive.</p>
 *
 * <h2>Ce que cet adaptateur fait passer pour une alerte</h2>
 * <p>Une evaluation de risque dont {@code alertTriggered} est vrai. C'est une
 * approximation defendable : le moteur de scoring tranche deja la decision
 * d'alerte et la fige. Ce qui manque, ce sont les attributs propres a une
 * alerte — son statut, son affectation, son cycle de vie — dont le module
 * investigation n'a justement pas besoin.</p>
 *
 * <p>{@code alertId} est rempli avec l'id du {@code risk_assessment}. Ces
 * identifiants ne seront PAS ceux de la future table {@code alert} : c'est
 * pourquoi {@code investigation_case_alert} conserve aussi
 * {@code transaction_id}, qui reste stable et permettra le remappage.</p>
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class RiskAssessmentAlertAdapter implements AlertLookupPort {

    private final RiskAssessmentRepository assessmentRepository;

    @PostConstruct
    void warnProvisional() {
        log.warn("Module investigation : port d'alerte servi par l'adaptateur PROVISOIRE "
                + "sur risk_assessment. A remplacer par l'implementation du module alerte.");
    }

    @Override
    public Optional<AlertSnapshot> findByTransactionId(Long transactionId) {
        if (transactionId == null) {
            return Optional.empty();
        }
        return assessmentRepository.findByTransactionId(transactionId)
                // Une evaluation sans alerte declenchee n'est pas une alerte :
                // sans ce filtre, toute transaction evaluee ouvrirait un dossier.
                .filter(assessment -> Boolean.TRUE.equals(assessment.getAlertTriggered()))
                .map(this::toSnapshot);
    }

    @Override
    public String sourceName() {
        return "risk_assessment (provisoire)";
    }

    private AlertSnapshot toSnapshot(RiskAssessment assessment) {
        return new AlertSnapshot(
                assessment.getId(),
                assessment.getTransactionId(),
                assessment.getClientId(),
                assessment.getTotalScore(),
                assessment.getRiskLevel(),
                assessment.getAlertReason(),
                assessment.getEvaluatedAt()
        );
    }
}
