package com.copilote.antifraud.backend.risk.event;

import com.copilote.antifraud.backend.risk.enums.RiskLevel;

import java.time.LocalDateTime;

/**
 * Une alerte vient d'etre declenchee et persistee.
 *
 * <h2>Pourquoi un evenement et non un appel direct</h2>
 * <p>Si {@code RiskEngineServiceImpl} appelait le service d'investigation, le
 * module risk dependrait du module investigation, et le moteur de scoring
 * deviendrait intestable seul. Surtout, un bug dans l'ouverture de dossier
 * annulerait l'evaluation : le scoring est la fonction centrale, l'ouverture de
 * dossier une reaction en aval. Elle ne doit jamais pouvoir la faire echouer.</p>
 *
 * <p>Cet evenement vit dans le module risk et non dans le module investigation :
 * le producteur possede son evenement, le consommateur en depend. C'est ce sens
 * de dependance qui garde le module risk autonome.</p>
 *
 * <p>{@code reevaluation} distingue une premiere evaluation d'un rejeu. Le
 * consommateur n'en a pas besoin pour rester idempotent — la contrainte unique
 * sur {@code transaction_id} y suffit — mais c'est une information de
 * journalisation qui evite de croire a un afflux d'alertes quand quelqu'un
 * rejoue un lot.</p>
 */
public record AlertTriggeredEvent(
        Long assessmentId,
        Long transactionId,
        Long clientId,
        Integer totalScore,
        RiskLevel riskLevel,
        String reason,
        LocalDateTime evaluatedAt,
        boolean reevaluation
) {
}