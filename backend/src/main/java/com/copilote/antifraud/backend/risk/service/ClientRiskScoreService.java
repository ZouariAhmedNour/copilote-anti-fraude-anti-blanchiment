package com.copilote.antifraud.backend.risk.service;

import com.copilote.antifraud.backend.client.repository.ClientRepository;
import com.copilote.antifraud.backend.risk.repository.RiskAssessmentRepository;
import com.copilote.antifraud.backend.transaction.entity.Transaction;
import com.copilote.antifraud.backend.transaction.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

/**
 * Tient a jour {@code client.risk_score}.
 *
 * <p>Avant ce service, la colonne n'etait ecrite nulle part : elle restait a la
 * valeur de creation (0) quel que soit le comportement du client. Le score
 * client est desormais le PIRE score du moteur de risque sur les transactions
 * de la fenetre comportementale (par defaut 90 jours).</p>
 *
 * <p>Volontairement NON transactionnel au niveau de la classe : chaque appel a
 * {@code RiskEngineService.evaluateTransaction} commit dans sa propre
 * transaction, ce qui declenche les listeners AFTER_COMMIT (creation de
 * l'alerte, notifications, rattachement au dossier d'investigation).</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ClientRiskScoreService {

    /** Garde-fou : un recalcul de profil ne doit pas evaluer des milliers de transactions. */
    private static final int MAX_REASSESSED_TRANSACTIONS = 100;

    private final RiskEngineService riskEngineService;
    private final RiskAssessmentRepository assessmentRepository;
    private final TransactionRepository transactionRepository;
    private final ClientRepository clientRepository;
    private final PlatformTransactionManager transactionManager;

    @Value("${behavior.window-days:90}")
    private int windowDays;

    /**
     * Re-evalue les transactions recentes du client avec le profil a jour, puis
     * recalcule son score. Indispensable pour les transactions inserees
     * directement en SQL (seed) : elles n'ont jamais traverse le moteur.
     *
     * @return nombre de transactions evaluees
     */
    public int reassessRecentTransactions(Long clientId) {
        LocalDateTime since = LocalDateTime.now().minusDays(windowDays);
        Page<Transaction> page = transactionRepository
                .findBySourceAccount_Client_IdAndTransactionDateGreaterThanEqual(
                        clientId, since,
                        PageRequest.of(0, MAX_REASSESSED_TRANSACTIONS,
                                Sort.by(Sort.Direction.DESC, "transactionDate")));

        int evaluated = 0;
        for (Transaction transaction : page.getContent()) {
            try {
                riskEngineService.evaluateTransaction(transaction.getId());
                evaluated++;
            } catch (RuntimeException ex) {
                log.warn("Re-evaluation de la transaction {} (client {}) impossible : {}",
                        transaction.getId(), clientId, ex.getMessage());
            }
        }

        BigDecimal score = refreshClientScore(clientId);
        log.info("Client {} : {} transaction(s) re-evaluee(s), score de risque = {}",
                clientId, evaluated, score);
        return evaluated;
    }

    /** Recalcule et persiste le score du client a partir des evaluations existantes. */
    public BigDecimal refreshClientScore(Long clientId) {
        if (clientId == null) {
            return BigDecimal.ZERO;
        }
        // Transaction PROPRE (REQUIRES_NEW) : cette methode est aussi appelee
        // depuis des listeners AFTER_COMMIT, ou la transaction d'origine est
        // terminee. Sans cela, l'UPDATE echoue avec « No active transaction ».
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        return tx.execute(status -> {
            Integer max = assessmentRepository.findMaxScoreSince(
                    clientId, LocalDateTime.now().minusDays(windowDays));
            int bounded = max == null ? 0 : Math.max(0, Math.min(100, max));
            BigDecimal score = BigDecimal.valueOf(bounded).setScale(2, RoundingMode.HALF_UP);
            clientRepository.updateRiskScore(clientId, score);
            return score;
        });
    }
}
