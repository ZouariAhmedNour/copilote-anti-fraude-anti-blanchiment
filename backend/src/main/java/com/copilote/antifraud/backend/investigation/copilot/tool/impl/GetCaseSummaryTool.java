package com.copilote.antifraud.backend.investigation.copilot.tool.impl;

import com.copilote.antifraud.backend.common.groq.dto.GroqTool;
import com.copilote.antifraud.backend.investigation.copilot.tool.CopilotTool;
import com.copilote.antifraud.backend.investigation.entity.InvestigationCase;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseAlertRepository;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseRepository;
import com.copilote.antifraud.backend.investigation.repository.projection.VerdictCount;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.StringJoiner;

/**
 * Outil {@code get_case_summary} : l'identite du dossier en cours.
 *
 * <p>C'est presque toujours le premier appel du modele, et il est sans
 * parametre : le dossier est impose par le serveur.</p>
 *
 * <p><b>Pseudonymisation.</b> Le client sort en {@code client_id}, jamais en
 * nom. C'est possible sans effort ici parce que {@link InvestigationCase} porte
 * un {@code Long clientId} et non un {@code @ManyToOne Client} : la PII n'est
 * pas atteignable depuis l'agregat, donc pas oubliable par distraction.</p>
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class GetCaseSummaryTool implements CopilotTool {

    private final InvestigationCaseRepository caseRepository;
    private final InvestigationCaseAlertRepository alertRepository;

    @Override
    public String name() {
        return "get_case_summary";
    }

    @Override
    public GroqTool definition() {
        return GroqTool.function(
                name(),
                """
                Synthese du dossier d'investigation en cours : statut, priorite, \
                nombre d'alertes, montant total, score de risque maximal, bornes de \
                l'activite suspecte et repartition des verdicts deja poses. \
                Appelle cet outil en premier pour situer le dossier. \
                Aucun parametre : le dossier est impose par le serveur, tu ne peux \
                pas en consulter un autre.""",
                GroqTool.noParameters()
        );
    }

    @Override
    public String execute(Long caseId, JsonNode arguments) {
        Optional<InvestigationCase> found = caseRepository.findById(caseId);
        if (found.isEmpty()) {
            return "Erreur : dossier introuvable.";
        }
        InvestigationCase c = found.get();

        StringJoiner out = new StringJoiner("\n");
        out.add("reference: " + c.getReference());
        out.add("client_id: " + c.getClientId());
        out.add("statut: " + c.getStatus() + " (" + c.getStatus().getLabel() + ")");
        out.add("priorite: " + c.getPriority() + " (" + c.getPriority().getLabel() + ")");
        out.add("titre: " + c.getTitle());
        out.add("nombre_alertes: " + c.getAlertCount());
        out.add("montant_total: " + c.getTotalAmount());
        out.add("score_risque_max: " + c.getMaxRiskScore() + "/100");
        out.add("niveau_risque_max: " + (c.getMaxRiskLevel() == null ? "inconnu" : c.getMaxRiskLevel().name()));
        out.add("premiere_activite: " + text(c.getFirstAlertAt()));
        out.add("derniere_activite: " + text(c.getLastAlertAt()));
        out.add("ouvert_le: " + text(c.getOpenedAt()));
        out.add("dossier_affecte: " + (c.getAssignedTo() == null ? "non" : "oui"));

        if (c.getClosedAt() != null) {
            out.add("cloture_le: " + text(c.getClosedAt()));
        }
        if (c.getResolution() != null && !c.getResolution().isBlank()) {
            out.add("conclusion_analyste: " + c.getResolution());
        }

        List<VerdictCount> verdicts = alertRepository.countVerdictsByCaseId(caseId);
        if (verdicts.isEmpty()) {
            out.add("verdicts: aucune alerte");
        } else {
            StringJoiner v = new StringJoiner(", ");
            verdicts.forEach(vc -> v.add(vc.getVerdict().name() + "=" + vc.getTotal()));
            out.add("verdicts: " + v);
        }

        return out.toString();
    }

    private String text(Object value) {
        return value == null ? "inconnu" : value.toString();
    }
}