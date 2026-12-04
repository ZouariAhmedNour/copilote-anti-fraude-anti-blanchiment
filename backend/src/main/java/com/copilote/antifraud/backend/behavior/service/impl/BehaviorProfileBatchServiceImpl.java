package com.copilote.antifraud.backend.behavior.service.impl;

import com.copilote.antifraud.backend.behavior.config.BehaviorProperties;
import com.copilote.antifraud.backend.behavior.repository.BehaviorTransactionRepository;
import com.copilote.antifraud.backend.behavior.service.BehaviorProfileBatchService;
import com.copilote.antifraud.backend.behavior.service.BehaviorProfileService;
import com.copilote.antifraud.backend.transaction.enums.TransactionStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Recalcul de masse : un bean separe, une transaction par client.
 *
 * <h2>Le bug corrige ici</h2>
 * L'ancienne implementation portait la boucle dans le meme bean que
 * {@code rebuildProfile} et l'appelait par {@code this.rebuildProfile(...)}.
 * Un appel interne ne traverse pas le proxy Spring : l'annotation
 * {@code @Transactional} du callee etait donc ignoree, et les N clients
 * partageaient la transaction ouverte par l'appelant.
 *
 * <p>Consequence concrete : a la premiere exception JPA, la transaction unique
 * passait en {@code rollback-only}. Le {@code try/catch} autour de l'appel
 * donnait l'illusion d'isoler l'erreur — la boucle continuait, les logs
 * affichaient "1 echec, 299 succes" — puis le commit final levait
 * {@code UnexpectedRollbackException} et les 299 profils recalcules etaient
 * perdus avec le premier.
 *
 * <p>Ici, la classe injecte l'interface {@link BehaviorProfileService} : chaque
 * appel part vers le proxy, ouvre sa propre transaction et commite
 * independamment. Un client en erreur ne coute que lui-meme.</p>
 *
 * <p>La methode n'est deliberement <b>pas</b> annotee {@code @Transactional} :
 * une transaction englobante recreerait exactement le probleme, puisque les
 * transactions filles s'y joindraient par defaut
 * ({@code Propagation.REQUIRED}).</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BehaviorProfileBatchServiceImpl implements BehaviorProfileBatchService {

    private static final TransactionStatus HISTORY_STATUS = TransactionStatus.COMPLETED;

    private final BehaviorProperties properties;
    private final BehaviorProfileService profileService;
    private final BehaviorTransactionRepository transactionRepository;

    @Override
    public int rebuildAllProfiles(Integer windowDaysOverride, Integer maturityDaysOverride) {

        int windowDays = windowDaysOverride != null && windowDaysOverride > 0
                ? windowDaysOverride
                : properties.getWindowDays();

        LocalDateTime since = LocalDateTime.now().minusDays(windowDays);

        // On ne recalcule que les clients ayant bouge dans la fenetre : recalculer
        // un profil dont l'historique est vide produirait INSUFFICIENT_DATA a
        // chaque passage, pour rien.
        List<Long> clientIds = transactionRepository.findClientIdsWithTransactionsSince(HISTORY_STATUS, since);

        log.info("Recalcul de masse : {} client(s) actif(s) sur {} jours", clientIds.size(), windowDays);

        long startedAt = System.nanoTime();
        int succeeded = 0;
        int failed = 0;

        for (int i = 0; i < clientIds.size(); i++) {
            Long clientId = clientIds.get(i);
            try {
                // Appel a travers le proxy : transaction propre, commit propre.
                profileService.rebuildProfile(clientId, windowDaysOverride, maturityDaysOverride);
                succeeded++;
            } catch (RuntimeException ex) {
                failed++;
                // On journalise sans la stacktrace complete : sur un lot de
                // plusieurs centaines, la trace noierait le log utile.
                log.warn("Recalcul du profil du client {} en echec : {}", clientId, ex.getMessage());
            }

            int processed = i + 1;
            if (properties.getBatchLogEvery() > 0 && processed % properties.getBatchLogEvery() == 0) {
                log.info("Recalcul de masse : {}/{} traites", processed, clientIds.size());
            }
        }

        Duration elapsed = Duration.ofNanos(System.nanoTime() - startedAt);
        log.info("Recalcul de masse termine : {} reussis, {} en echec, en {} s",
                succeeded, failed, elapsed.toMillis() / 1000d);

        return succeeded;
    }
}