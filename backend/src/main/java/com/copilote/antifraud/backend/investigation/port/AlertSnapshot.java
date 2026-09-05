package com.copilote.antifraud.backend.investigation.port;

import com.copilote.antifraud.backend.risk.enums.RiskLevel;

import java.time.LocalDateTime;

/**
 * Ce dont le module investigation a besoin d'une alerte, et rien de plus.
 *
 * <p>C'est le contrat que devra remplir le module alerte quand il existera. Il
 * est deliberement minimal : sept champs, tous des identifiants ou des mesures.
 * Plus ce contrat est etroit, moins le module alerte a de chances de casser
 * celui-ci en evoluant.</p>
 *
 * <p>{@code alertId} est {@code null} tant que le module alerte n'existe pas :
 * l'adaptateur provisoire renvoie alors l'id de l'evaluation de risque, mais
 * un futur adaptateur pourrait ne pas en avoir. Le code appelant ne doit jamais
 * supposer qu'il est renseigne.</p>
 *
 * <p>Aucune donnee personnelle ici, et c'est intentionnel : le module
 * investigation n'a pas besoin de savoir comment s'appelle le client pour
 * ouvrir un dossier a son sujet.</p>
 */
public record AlertSnapshot(
        Long alertId,
        Long transactionId,
        Long clientId,
        Integer riskScore,
        RiskLevel riskLevel,
        String reason,
        LocalDateTime triggeredAt
) {
}
