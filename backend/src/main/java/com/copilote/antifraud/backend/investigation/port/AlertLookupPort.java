package com.copilote.antifraud.backend.investigation.port;

import java.util.Optional;

/**
 * Ce que le module investigation attend du monde des alertes.
 *
 * <h2>Pourquoi une interface plutot qu'un appel direct</h2>
 * <p>Le module alerte est developpe dans un autre lot. Sans cette interface, il
 * y aurait deux mauvaises options : attendre qu'il existe pour commencer, ou
 * ecrire le module investigation contre {@code risk_assessment} puis le
 * reecrire quand la vraie entite arrive.</p>
 *
 * <p>Avec elle, le module investigation declare son besoin, un adaptateur
 * provisoire le satisfait des aujourd'hui depuis {@code risk_assessment}, et le
 * jour ou la vraie entite {@code Alert} existe, il suffit de fournir une autre
 * implementation : pas une ligne du module investigation ne bouge.</p>
 *
 * <p>C'est la dependance qui s'inverse — le module investigation ne depend pas
 * du module alerte, c'est le module alerte qui viendra se brancher sur ce
 * contrat.</p>
 */
public interface AlertLookupPort {

    /**
     * Alerte associee a une transaction, si elle en a une.
     *
     * <p>{@code Optional} vide et non exception : une transaction sans alerte
     * est un cas normal, pas une erreur.</p>
     */
    Optional<AlertSnapshot> findByTransactionId(Long transactionId);

    /**
     * Nom de l'implementation active, journalise au demarrage.
     *
     * <p>Detail volontaire : quand ton collegue branchera son module, les logs
     * de demarrage diront lequel des deux repond. Sans ca, un adaptateur
     * provisoire oublie en place pendant des mois est indetectable.</p>
     */
    String sourceName();
}
