package com.copilote.antifraud.backend.behavior.service;

import com.copilote.antifraud.backend.behavior.dto.response.BehaviorProfileResponseDto;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorStatusCountDto;

import java.util.List;

/**
 * Calcul et lecture du profil comportemental d'un client.
 *
 * <p>Le recalcul global vit dans {@link BehaviorProfileBatchService} : le
 * separer garantit que chaque client est traite dans SA transaction, sans quoi
 * une seule erreur emporterait tout le lot.</p>
 */
public interface BehaviorProfileService {

    /**
     * Recalcule integralement le profil d'un client et le persiste.
     *
     * <p>Idempotent : la ligne de profil est mise a jour en place et les trois
     * tables d'habitudes sont entierement remplacees.</p>
     *
     * @param clientId             client concerne
     * @param windowDaysOverride   profondeur d'historique, ou {@code null} pour la valeur configuree
     * @param maturityDaysOverride duree de la zone recente exclue de la baseline,
     *                             ou {@code null} pour la valeur configuree
     */
    BehaviorProfileResponseDto rebuildProfile(Long clientId, Integer windowDaysOverride, Integer maturityDaysOverride);

    /**
     * Profil stocke d'un client.
     *
     * @throws com.copilote.antifraud.backend.behavior.exception.ProfileNotAvailableException
     *         si aucun profil n'a encore ete calcule
     */
    BehaviorProfileResponseDto getProfile(Long clientId);

    /** Profil du client identifie par son sujet Keycloak, pour l'espace self-service. */
    BehaviorProfileResponseDto getProfileForKeycloakUser(String keycloakId);

    /**
     * Repartition des profils par statut, agregee cote base.
     * Evite au front de parcourir tous les clients pour afficher des compteurs.
     */
    List<BehaviorStatusCountDto> countByStatus();
}