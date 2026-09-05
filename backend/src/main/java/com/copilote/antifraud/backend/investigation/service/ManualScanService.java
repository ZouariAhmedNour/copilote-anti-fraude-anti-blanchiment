package com.copilote.antifraud.backend.investigation.service;

import com.copilote.antifraud.backend.investigation.dto.request.ManualScanRequestDto;
import com.copilote.antifraud.backend.investigation.dto.response.ManualScanResponseDto;

/**
 * Constitution manuelle d'un dossier a partir des transactions d'un client.
 *
 * <h2>Pourquoi ce service existe</h2>
 * <p>Le chemin normal est automatique : le moteur de risque declenche une
 * alerte, l'evenement part, le listener ouvre ou alimente le dossier. Ce chemin
 * suppose que quelqu'un ait appele le screening sur chaque transaction — ce que
 * fera le module alerte quand il existera.</p>
 *
 * <p>En attendant, un analyste qui a un doute sur un client n'a aucun moyen
 * d'agir. Ce service comble ce trou : il applique le screening a l'historique
 * recent du client et laisse le mecanisme normal faire le reste.</p>
 *
 * <h2>Ce que ce service n'est PAS</h2>
 * <p>Ce n'est pas une creation de dossier. Il n'y a pas d'endpoint qui cree un
 * dossier vide, et il n'en faut pas : un dossier tire sa valeur d'audit du fait
 * qu'il pointe vers des faits mesures. Ce service cherche les faits, et le
 * dossier nait de ce qu'il trouve. S'il ne trouve rien, il refuse.</p>
 *
 * <h2>A DEPRECIER quand le module alerte sera livre</h2>
 * <p>Il gardera alors son utilite comme outil de rattrapage — rejouer un client
 * apres une retarification des regles, par exemple — mais il cessera d'etre le
 * seul chemin d'entree.</p>
 */
public interface ManualScanService {

    /**
     * Examine les transactions recentes d'un client et rattache les suspectes.
     *
     * <p><b>Idempotent</b> au sens utile du terme : relancer le scan ne cree ni
     * dossier en double ni liaison en double. Il rafraichit les scores figes,
     * ce qui est le comportement voulu apres une modification des regles.</p>
     *
     * <p><b>Non atomique</b>, et volontairement. Chaque transaction est evaluee
     * et rattachee dans sa propre transaction de base. Une erreur sur la
     * quinzieme n'annule pas les quatorze premieres : sur une operation longue,
     * un travail partiel acquis vaut mieux qu'un tout-ou-rien qui perd tout au
     * dernier obstacle.</p>
     *
     * @param clientId client a examiner
     * @param request  motif obligatoire, et surcharges facultatives des reglages
     * @param actor    {@code preferred_username} de l'analyste, pour la trace
     * @return le compte rendu du scan
     * @throws com.copilote.antifraud.backend.client.exception.ResourceNotFoundException
     *         si le client n'existe pas
     * @throws com.copilote.antifraud.backend.common.config.BusinessRuleException
     *         si le scan est desactive, si le client n'a aucune transaction, ou
     *         si aucune transaction examinee n'atteint le seuil de gravite
     */
    ManualScanResponseDto scanClient(Long clientId, ManualScanRequestDto request, String actor);
}