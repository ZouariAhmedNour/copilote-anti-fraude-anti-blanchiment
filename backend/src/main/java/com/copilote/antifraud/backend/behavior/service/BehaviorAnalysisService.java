package com.copilote.antifraud.backend.behavior.service;

import com.copilote.antifraud.backend.behavior.dto.response.BehaviorAnalysisResponseDto;

/**
 * Confrontation d'une transaction a la baseline comportementale de son client.
 */
public interface BehaviorAnalysisService {

    /**
     * Analyse une transaction et renvoie ses ecarts, un score agrege 0..100 et
     * une severite globale.
     *
     * <p>La reference utilisee est la <b>baseline</b> du profil, qui s'arrete
     * {@code behavior.maturity-days} jours avant maintenant. Une transaction
     * recente n'entre donc pas dans sa propre reference. Pour une transaction
     * ancienne, deja comprise dans la baseline, le champ
     * {@code transactionInBaseline} du resultat le signale : la comparaison
     * reste saine car le z-score robuste repose sur la mediane et le MAD, que
     * l'ajout d'une valeur unique ne deplace pratiquement pas.</p>
     *
     * @throws com.copilote.antifraud.backend.behavior.exception.ProfileNotAvailableException
     *         si la transaction n'existe pas
     */
    BehaviorAnalysisResponseDto analyzeTransaction(Long transactionId);
}