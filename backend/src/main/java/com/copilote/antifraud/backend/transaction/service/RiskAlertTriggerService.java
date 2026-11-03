package com.copilote.antifraud.backend.transaction.service;

import com.copilote.antifraud.backend.risk.dto.response.RiskAssessmentResponseDto;
import com.copilote.antifraud.backend.risk.service.RiskEngineService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Evaluation de risque automatique apres la creation d'une transaction.
 *
 * <p>REQUIRES_NEW : s'execute dans sa propre transaction, independante de la
 * creation de la transaction bancaire. Une erreur ici n'annule jamais le virement.</p>
 *
 * <p>La creation de l'ALERTE n'est plus faite ici : le moteur publie un
 * {@code AlertTriggeredEvent} quand le seuil est franchi, et
 * {@code AlertModuleSyncListener} cree l'alerte + les notifications. Ainsi le
 * scan manuel et les re-evaluations produisent eux aussi des alertes, sans
 * doublon.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RiskAlertTriggerService {

    private final RiskEngineService riskEngineService;

    /*
     * Ne rien faire d'autre ici que l'evaluation : toute exception levee par un
     * repository dans cette transaction la marquerait rollback-only, et le
     * commit final annulerait l'evaluation ET l'evenement d'alerte (pas
     * d'alerte, pas de notification). Le score client est rafraichi a part,
     * par TransactionCreatedEventListener.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void evaluateAndAlert(Long transactionId, Long clientId) {
        try {
            RiskAssessmentResponseDto assessment = riskEngineService.evaluateTransaction(transactionId);

            Long owner = assessment.getClientId() != null ? assessment.getClientId() : clientId;

            if (Boolean.TRUE.equals(assessment.getAlertTriggered())) {
                log.warn("Transaction {} (client {}) en alerte — Score: {}, Niveau: {}",
                        transactionId, owner, assessment.getTotalScore(), assessment.getRiskLevel());
            } else {
                log.info("Transaction {} conforme (Score: {})", transactionId, assessment.getTotalScore());
            }
        } catch (Exception ex) {
            log.error("Echec evaluation risque auto pour transaction {}: {}",
                    transactionId, ex.getMessage(), ex);
        }
    }
}
