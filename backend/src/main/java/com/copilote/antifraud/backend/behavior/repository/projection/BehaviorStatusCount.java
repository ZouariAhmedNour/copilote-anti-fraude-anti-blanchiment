package com.copilote.antifraud.backend.behavior.repository.projection;

import com.copilote.antifraud.backend.behavior.enums.BehaviorStatus;

/**
 * Nombre de profils par statut comportemental.
 * Permet au front d'afficher des compteurs globaux sans parcourir la liste
 * complete des clients (un seul {@code GROUP BY} cote base).
 */
public interface BehaviorStatusCount {

    BehaviorStatus getStatus();

    Long getTotal();
}