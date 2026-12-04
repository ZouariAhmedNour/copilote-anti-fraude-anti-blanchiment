package com.copilote.antifraud.backend.investigation.copilot.tool.impl;

import com.copilote.antifraud.backend.common.groq.dto.GroqTool;
import com.copilote.antifraud.backend.investigation.copilot.tool.CopilotTool;
import com.copilote.antifraud.backend.investigation.copilot.tool.ToolArguments;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseAlertRepository;
import com.copilote.antifraud.backend.risk.entity.RiskAssessment;
import com.copilote.antifraud.backend.risk.entity.RiskFactor;
import com.copilote.antifraud.backend.risk.repository.RiskAssessmentRepository;
import com.copilote.antifraud.backend.risk.repository.RiskFactorRepository;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.StringJoiner;

/**
 * Outil {@code get_transaction_risk_factors} : la decomposition du score,
 * ligne par ligne.
 *
 * <h2>L'outil le plus important des cinq</h2>
 * <p>Le score n'est pas produit par le modele : il vient du moteur de regles
 * en base, qui a enregistre chaque facteur declenche avec ses points et son
 * {@code evidence} brut. Le copilote ne fait que <b>lire et reformuler</b> cette
 * explication deja calculee. Debrancher Groq ne change rien au score —
 * seulement la qualite de sa mise en mots.</p>
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class GetTransactionRiskFactorsTool implements CopilotTool {

    private final InvestigationCaseAlertRepository alertRepository;
    private final RiskAssessmentRepository assessmentRepository;
    private final RiskFactorRepository factorRepository;

    @Override
    public String name() {
        return "get_transaction_risk_factors";
    }

    @Override
    public GroqTool definition() {
        return GroqTool.function(
                name(),
                """
                Decomposition du score de risque d'une transaction du dossier : \
                chaque regle declenchee, les points qu'elle a ajoutes, sa severite et \
                sa preuve chiffree (z-score, mediane, ponderation). \
                C'est l'explication OFFICIELLE calculee par le moteur de regles : \
                appuie-toi exclusivement sur ces chiffres pour justifier un score et \
                n'en invente jamais d'autres. \
                L'identifiant doit provenir de list_case_alerts.""",
                GroqTool.object()
                        .integer("transaction_id",
                                "Identifiant de la transaction, tel que renvoye par list_case_alerts.",
                                true, null, null)
                        .build()
        );
    }

    @Override
    public String execute(Long caseId, JsonNode arguments) {
        Long transactionId = ToolArguments.readLong(arguments, "transaction_id");
        if (transactionId == null) {
            return "Erreur : parametre transaction_id manquant ou non numerique. "
                    + "Appelle d'abord list_case_alerts pour obtenir les identifiants valides.";
        }

        if (!alertRepository.existsByCaseIdAndTransactionId(caseId, transactionId)) {
            log.warn("Copilote : lecture de facteurs refusee — transaction {} hors du dossier {}",
                    transactionId, caseId);
            return "Acces refuse : la transaction " + transactionId + " n'appartient pas a ce dossier.";
        }

        Optional<RiskAssessment> found = assessmentRepository.findByTransactionId(transactionId);
        if (found.isEmpty()) {
            return "Aucune evaluation de risque enregistree pour la transaction " + transactionId + ".";
        }
        RiskAssessment a = found.get();

        StringJoiner out = new StringJoiner("\n");
        out.add("transaction_id: " + transactionId);
        out.add("score_total: " + a.getTotalScore() + "/100");
        out.add("score_de_base: " + a.getBaseScore());
        out.add("niveau: " + (a.getRiskLevel() == null ? "inconnu" : a.getRiskLevel().name()));
        out.add("alerte_declenchee: " + (Boolean.TRUE.equals(a.getAlertTriggered()) ? "oui" : "non"));
        if (a.getAlertReason() != null && !a.getAlertReason().isBlank()) {
            out.add("motif_decision_alerte: " + a.getAlertReason());
        }
        out.add("profil_comportemental_disponible: "
                + (Boolean.TRUE.equals(a.getProfileAvailable()) ? "oui" : "non"));
        if (a.getBehaviorStatus() != null) {
            out.add("statut_comportemental_a_l_evaluation: " + a.getBehaviorStatus().name());
        }
        out.add("evalue_le: " + (a.getEvaluatedAt() == null ? "inconnu" : a.getEvaluatedAt().toString()));

        List<RiskFactor> factors = factorRepository.findByAssessmentIdOrderByPointsDesc(a.getId());
        if (factors.isEmpty()) {
            out.add("facteurs: aucun facteur enregistre");
            return out.toString();
        }

        out.add("facteurs (" + factors.size() + ", contribution decroissante) :");
        for (RiskFactor f : factors) {
            StringJoiner line = new StringJoiner("; ");
            line.add("type=" + (f.getType() == null ? "inconnu" : f.getType().name()));
            line.add("points=" + f.getPoints());
            line.add("severite=" + (f.getSeverity() == null ? "inconnue" : f.getSeverity().name()));
            if (f.getDescription() != null && !f.getDescription().isBlank()) {
                line.add("explication=" + f.getDescription());
            }
            if (f.getEvidence() != null && !f.getEvidence().isBlank()) {
                line.add("preuve=" + f.getEvidence());
            }
            out.add("- " + line);
        }

        return out.toString();
    }
}