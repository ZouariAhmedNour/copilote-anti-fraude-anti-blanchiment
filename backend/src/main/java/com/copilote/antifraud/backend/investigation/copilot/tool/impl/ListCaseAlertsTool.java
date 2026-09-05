package com.copilote.antifraud.backend.investigation.copilot.tool.impl;

import com.copilote.antifraud.backend.common.groq.dto.GroqTool;
import com.copilote.antifraud.backend.investigation.copilot.config.InvestigationCopilotProperties;
import com.copilote.antifraud.backend.investigation.copilot.tool.CopilotTool;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseAlertRepository;
import com.copilote.antifraud.backend.investigation.repository.projection.CaseAlertDetail;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.StringJoiner;

/**
 * Outil {@code list_case_alerts} : les alertes du dossier, la plus grave
 * d'abord.
 *
 * <h2>Ce que cet outil ne renvoie pas</h2>
 * <p>Pas de {@code beneficiaryName} : la pseudonymisation est une condition de
 * <b>sortie vers le modele</b>, pas une regle interne. Le PAYS du beneficiaire
 * sort — il porte le signal de risque et n'identifie personne.</p>
 *
 * <p>Pas de {@code motif} non plus par defaut : texte libre saisi par
 * l'emetteur, donc controle par l'attaquant. Il ne sort que si
 * {@code investigation.copilot.expose-transaction-motif=true}.</p>
 *
 * <h2>Liste bornee</h2>
 * <p>{@code investigation.copilot.max-alerts-in-context} plafonne le nombre de
 * lignes. Quand la liste est tronquee, on le DIT au modele.</p>
 */
@Component
@RequiredArgsConstructor
public class ListCaseAlertsTool implements CopilotTool {

    private final InvestigationCaseAlertRepository alertRepository;
    private final InvestigationCopilotProperties properties;

    @Override
    public String name() {
        return "list_case_alerts";
    }

    @Override
    public GroqTool definition() {
        return GroqTool.function(
                name(),
                """
                Liste les alertes rattachees au dossier en cours, de la plus grave a \
                la moins grave : identifiant de transaction, montant, devise, date, \
                score et niveau de risque, motif du declenchement, pays du \
                beneficiaire, indicateurs « nouveau beneficiaire » et « nouveau pays », \
                et verdict de l'analyste. \
                Utilise l'identifiant de transaction renvoye ici pour appeler \
                get_transaction_details ou get_transaction_risk_factors. \
                Les noms de personnes ne sont jamais communiques : raisonne sur les \
                identifiants.""",
                GroqTool.object()
                        .integer("limit",
                                "Nombre maximal d'alertes a renvoyer. Facultatif, plafonne par le serveur.",
                                false, 1, null)
                        .build()
        );
    }

    @Override
    public String execute(Long caseId, JsonNode arguments) {
        int cap = properties.getMaxAlertsInContext();
        int limit = cap;

        JsonNode limitNode = arguments.get("limit");
        if (limitNode != null && limitNode.canConvertToInt()) {
            int asked = limitNode.asInt();
            if (asked > 0) {
                limit = Math.min(asked, cap);
            }
        }

        List<CaseAlertDetail> details = alertRepository.findDetailsByCaseId(caseId);
        if (details.isEmpty()) {
            return "Aucune alerte rattachee a ce dossier.";
        }

        int total = details.size();
        boolean truncated = total > limit;
        List<CaseAlertDetail> shown = truncated ? details.subList(0, limit) : details;

        StringJoiner out = new StringJoiner("\n");
        out.add("alertes_totales_dans_le_dossier: " + total);
        if (truncated) {
            out.add("ATTENTION: seules les " + limit + " alertes les plus graves sont listees ci-dessous. "
                    + "Ne conclus pas que le dossier n'en compte que " + limit + ".");
        }

        for (CaseAlertDetail d : shown) {
            StringJoiner line = new StringJoiner("; ");
            line.add("transaction_id=" + d.getTransactionId());
            line.add("reference=" + nullSafe(d.getTransactionReference()));
            line.add("montant=" + d.getAmount() + " " + (d.getCurrency() == null ? "" : d.getCurrency().name()));
            line.add("date=" + nullSafe(d.getTransactionDate()));
            line.add("score=" + d.getRiskScore() + "/100");
            line.add("niveau=" + (d.getRiskLevel() == null ? "inconnu" : d.getRiskLevel().name()));
            line.add("pays_beneficiaire=" + nullSafe(d.getBeneficiaryCountry()));
            line.add("beneficiaire_id=" + nullSafe(d.getBeneficiaryId()));
            line.add("nouveau_beneficiaire=" + bool(d.getNewBeneficiary()));
            line.add("nouveau_pays=" + bool(d.getNewCountry()));
            line.add("verdict=" + (d.getVerdict() == null ? "PENDING" : d.getVerdict().name()));
            if (d.getAlertReason() != null && !d.getAlertReason().isBlank()) {
                line.add("raison_alerte=" + d.getAlertReason());
            }
            if (d.getVerdictNote() != null && !d.getVerdictNote().isBlank()) {
                line.add("note_analyste=" + d.getVerdictNote());
            }
            if (properties.isExposeTransactionMotif()
                    && d.getMotif() != null && !d.getMotif().isBlank()) {
                line.add("motif_saisi_par_le_client=<<<" + sanitize(d.getMotif()) + ">>>");
            }
            out.add("- " + line);
        }

        return out.toString();
    }

    private String sanitize(String raw) {
        String flat = raw.replace('\n', ' ').replace('\r', ' ')
                .replace(">>>", "> > >")
                .replace("<<<", "< < <");
        return flat.length() > 300 ? flat.substring(0, 300) + "…" : flat;
    }

    private String nullSafe(Object value) {
        return value == null ? "inconnu" : value.toString();
    }

    private String bool(Boolean value) {
        return value == null ? "inconnu" : (value ? "oui" : "non");
    }
}