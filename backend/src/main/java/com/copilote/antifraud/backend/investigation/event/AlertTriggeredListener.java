package com.copilote.antifraud.backend.investigation.event;

import com.copilote.antifraud.backend.investigation.config.InvestigationProperties;
import com.copilote.antifraud.backend.investigation.port.AlertLookupPort;
import com.copilote.antifraud.backend.investigation.port.AlertSnapshot;
import com.copilote.antifraud.backend.investigation.service.InvestigationCaseService;
import com.copilote.antifraud.backend.risk.event.AlertTriggeredEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Ouvre ou alimente le dossier d'investigation quand une alerte se declenche.
 *
 * <h2>Pourquoi AFTER_COMMIT</h2>
 * <p>L'ecoute par defaut serait synchrone et dans la transaction du moteur de
 * scoring : une exception ici annulerait l'evaluation. Or l'evaluation est la
 * fonction centrale, l'ouverture de dossier une reaction en aval. En
 * {@code AFTER_COMMIT}, l'evaluation est definitivement acquise avant que cette
 * classe ne soit appelee.</p>
 *
 * <h2>Pourquoi cette classe n'est PAS transactionnelle</h2>
 * <p>Elle doit pouvoir rejouer {@code registerAlert} apres un conflit d'unicite.
 * Sous PostgreSQL, une violation de contrainte marque la transaction courante
 * comme avortee : toute requete suivante echoue avec « current transaction is
 * aborted ». Un rejeu dans la meme transaction est donc impossible. La
 * transaction est ouverte par le service appele
 * ({@code REQUIRES_NEW}), ce qui donne a chaque tentative une transaction
 * neuve.</p>
 *
 * <h2>Pourquoi aucune exception ne sort d'ici</h2>
 * <p>En {@code AFTER_COMMIT}, une exception levee par le listener remonte
 * jusqu'a l'appelant HTTP. L'analyste verrait un 500 alors que le screening a
 * parfaitement reussi et que sa decision est en base. On journalise en
 * {@code error} et on rend la main : une alerte non rattachee reste visible dans
 * la file du module risk, elle n'est pas perdue.</p>
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class AlertTriggeredListener {

    private final InvestigationCaseService caseService;
    private final AlertLookupPort alertLookupPort;
    private final InvestigationProperties properties;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onAlertTriggered(AlertTriggeredEvent event) {

        if (!properties.isAutoOpenEnabled()) {
            log.debug("Ouverture automatique desactivee : alerte de la transaction {} ignoree",
                    event.transactionId());
            return;
        }

        AlertSnapshot snapshot = resolveSnapshot(event);

        int attempts = properties.getOpenRetryAttempts();
        for (int attempt = 1; attempt <= attempts; attempt++) {
            try {
                InvestigationCaseService.RegistrationOutcome outcome = caseService.registerAlert(snapshot);

                if (outcome.caseCreated()) {
                    log.info("Dossier {} OUVERT pour le client {} sur l'alerte de la transaction {}",
                            outcome.reference(), snapshot.clientId(), snapshot.transactionId());
                } else if (outcome.alertLinked()) {
                    log.info("Transaction {} rattachee au dossier existant {} (client {})",
                            snapshot.transactionId(), outcome.reference(), snapshot.clientId());
                } else {
                    log.debug("Transaction {} deja rattachee au dossier {} : score rafraichi",
                            snapshot.transactionId(), outcome.reference());
                }
                return;

            } catch (DataIntegrityViolationException ex) {
                // Course perdue contre une autre alerte du meme client :
                // uq_investigation_case_open_client a rejete le second INSERT.
                // La tentative suivante trouvera le dossier que l'autre vient
                // d'ouvrir et s'y rattachera.
                if (attempt == attempts) {
                    log.error("Rattachement de la transaction {} abandonne apres {} tentatives "
                                    + "(conflit persistant sur le dossier du client {})",
                            snapshot.transactionId(), attempts, snapshot.clientId(), ex);
                    return;
                }
                log.warn("Conflit d'ouverture pour le client {} (tentative {}/{}), nouvelle tentative",
                        snapshot.clientId(), attempt, attempts);

            } catch (RuntimeException ex) {
                // Volontairement avale : voir le javadoc de classe.
                log.error("Echec du rattachement de la transaction {} au dossier du client {}. "
                                + "L'evaluation de risque est intacte, l'alerte reste visible "
                                + "dans la file du module risk.",
                        snapshot.transactionId(), snapshot.clientId(), ex);
                return;
            }
        }
    }

    /**
     * Vue de l'alerte telle que la donne le module alerte, avec repli sur les
     * donnees de l'evenement.
     *
     * <p>Passer par le port plutot que d'utiliser directement l'evenement peut
     * sembler un detour — l'adaptateur provisoire relit la meme ligne. Mais le
     * jour ou le vrai module alerte existera, c'est de LUI que devra venir
     * {@code alertId}, pas du module risk. Le detour d'aujourd'hui est le
     * branchement de demain.</p>
     *
     * <p>Si le port ne trouve rien, on ouvre quand meme le dossier avec
     * {@code alertId = null} : perdre une alerte serait pire qu'une trace
     * incomplete. Le {@code warn} rend l'anomalie visible.</p>
     */
    private AlertSnapshot resolveSnapshot(AlertTriggeredEvent event) {
        return alertLookupPort.findByTransactionId(event.transactionId())
                .orElseGet(() -> {
                    log.warn("Aucune alerte trouvee via {} pour la transaction {} : "
                                    + "rattachement sans alert_id",
                            alertLookupPort.sourceName(), event.transactionId());
                    return new AlertSnapshot(
                            null,
                            event.transactionId(),
                            event.clientId(),
                            event.totalScore(),
                            event.riskLevel(),
                            event.reason(),
                            event.evaluatedAt());
                });
    }
}
