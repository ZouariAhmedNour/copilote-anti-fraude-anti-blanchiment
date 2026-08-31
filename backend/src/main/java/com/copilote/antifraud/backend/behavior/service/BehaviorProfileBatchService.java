package com.copilote.antifraud.backend.behavior.service;

/**
 * Recalcul de masse des profils comportementaux.
 *
 * <p>Volontairement dans un bean distinct de {@link BehaviorProfileService}.
 * Dans la version precedente, la boucle appelait {@code this.rebuildProfile(...)} :
 * un appel interne ne traverse pas le proxy Spring, donc aucune nouvelle
 * transaction n'etait ouverte. Les 300 clients partageaient une seule
 * transaction ; la premiere exception JPA la marquait {@code rollback-only} et
 * le {@code catch} de la boucle, qui semblait isoler les erreurs, ne protegeait
 * rien : le commit final echouait en {@code UnexpectedRollbackException} et le
 * lot entier etait perdu.</p>
 *
 * <p>En passant par un bean separe qui injecte {@code BehaviorProfileService},
 * chaque appel traverse reellement le proxy et obtient sa propre transaction.</p>
 */
public interface BehaviorProfileBatchService {

    /**
     * Recalcule le profil de tous les clients actifs sur la fenetre.
     *
     * @return nombre de profils effectivement recalcules (les echecs
     *         individuels sont journalises et ignores)
     */
    int rebuildAllProfiles(Integer windowDaysOverride, Integer maturityDaysOverride);
}