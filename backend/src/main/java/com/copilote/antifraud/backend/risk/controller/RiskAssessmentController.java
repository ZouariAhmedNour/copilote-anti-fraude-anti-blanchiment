package com.copilote.antifraud.backend.risk.controller;

import com.copilote.antifraud.backend.risk.dto.response.RiskAssessmentResponseDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskScreeningResponseDto;
import com.copilote.antifraud.backend.risk.service.RiskEngineService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Scoring endpoints: run the engine on a transaction, get the alert verdict, and
 * read the explanation.
 *
 * <p><b>Roles corriges.</b> L'ancien {@code hasAnyRole('ANALYST','ADMIN')} mettait
 * un {@code SUPER_ADMIN} en 403 sur tout le module : dans Keycloak, SUPER_ADMIN
 * est un role distinct, il n'herite pas d'ADMIN. Le COMPLIANCE_OFFICER — le
 * metier meme de la LCB-FT — etait exclu lui aussi. Les expressions sont
 * desormais alignees sur celles du module behavior.</p>
 */
@RestController
@RequestMapping("/api/v1/risk/assessments")
@RequiredArgsConstructor
@Tag(name = "Risk - Scoring", description = "Calcul du score de risque, declenchement d'alerte et explication")
@SecurityRequirement(name = "bearerAuth")
public class RiskAssessmentController {

    /** Lecture : tout le back-office, auditeur compris. */
    private static final String CAN_READ =
            "hasAnyRole('SUPER_ADMIN','ADMIN','ANALYST','SUPERVISOR','COMPLIANCE_OFFICER','AUDITOR')";

    /**
     * Evaluation : elle ECRIT en base et fige une decision d'alerte. L'AUDITOR en
     * est donc exclu — son role est de constater, pas de produire des evaluations.
     */
    private static final String CAN_EVALUATE =
            "hasAnyRole('SUPER_ADMIN','ADMIN','ANALYST','SUPERVISOR','COMPLIANCE_OFFICER')";

    private final RiskEngineService riskEngineService;

    // ==================================================================
    // Le verdict operationnel
    // ==================================================================

    /**
     * La question que se pose vraiment un analyste : faut-il agir ?
     *
     * <p>POST et non GET : l'appel analyse, score, tranche et PERSISTE la
     * decision. Idempotent malgre tout, grace a la contrainte unique sur
     * {@code transaction_id} — rejouer met a jour au lieu de dupliquer.</p>
     */
    @PostMapping("/transactions/{transactionId}/alert")
    @PreAuthorize(CAN_EVALUATE)
    @Operation(summary = "Analyser une transaction et dire si une alerte est declenchee",
            description = "Enchaine analyse comportementale, ponderation par les regles actives et "
                    + "comparaison au seuil d'alerte configure en base, puis persiste la decision. "
                    + "Retourne un verdict binaire justifie, avec les trois facteurs les plus "
                    + "contributifs. Le detail complet reste disponible sur "
                    + "GET /assessments/transactions/{transactionId}.\n\n"
                    + "Attention a `conclusive` : quand il vaut false, le client n'avait aucune "
                    + "baseline exploitable, donc `alertTriggered = false` ne signifie pas "
                    + "« transaction normale » mais « transaction non jugeable ».")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Verdict rendu et enregistre"),
            @ApiResponse(responseCode = "403", description = "Role insuffisant pour lancer une evaluation"),
            @ApiResponse(responseCode = "404", description = "Transaction introuvable")
    })
    public ResponseEntity<RiskScreeningResponseDto> screen(@PathVariable Long transactionId) {
        return ResponseEntity.ok(riskEngineService.screenTransaction(transactionId));
    }

    /** File de supervision : ce qui attend un analyste, le pire d'abord. */
    @GetMapping("/alerts")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Lister les transactions en alerte",
            description = "Evaluations dont la decision d'alerte est positive, score decroissant. "
                    + "Sert l'index partiel idx_risk_assessment_alert, qui ne couvre que ces lignes. "
                    + "Les facteurs ne sont pas charges : c'est une vue de liste.")
    @ApiResponse(responseCode = "200", description = "File d'alertes retournee")
    public ResponseEntity<List<RiskAssessmentResponseDto>> getAlerts(
            @RequestParam(name = "limit", defaultValue = "50") int limit) {
        return ResponseEntity.ok(riskEngineService.getTriggeredAlerts(limit));
    }

    // ==================================================================
    // Evaluation et consultation detaillees
    // ==================================================================

    @PostMapping("/transactions/{transactionId}")
    @PreAuthorize(CAN_EVALUATE)
    @Operation(summary = "Evaluer le risque d'une transaction",
            description = "Analyse comportementale, ponderation par les regles actives, decision "
                    + "d'alerte, puis persistance. Idempotent : rejouer l'appel met a jour "
                    + "l'evaluation existante au lieu de la dupliquer.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Evaluation effectuee et enregistree"),
            @ApiResponse(responseCode = "403", description = "Role insuffisant"),
            @ApiResponse(responseCode = "404", description = "Transaction introuvable")
    })
    public ResponseEntity<RiskAssessmentResponseDto> evaluate(@PathVariable Long transactionId) {
        return ResponseEntity.ok(riskEngineService.evaluateTransaction(transactionId));
    }

    @GetMapping("/transactions/{transactionId}")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Consulter l'evaluation d'une transaction",
            description = "Retourne le score, le niveau, la decision d'alerte et le detail des "
                    + "facteurs avec leurs preuves. La somme des points des facteurs est egale "
                    + "au score total : l'analyste peut refaire l'addition.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Evaluation trouvee"),
            @ApiResponse(responseCode = "404", description = "Aucune evaluation pour cette transaction")
    })
    public ResponseEntity<RiskAssessmentResponseDto> getByTransaction(@PathVariable Long transactionId) {
        return ResponseEntity.ok(riskEngineService.getAssessmentByTransaction(transactionId));
    }

    @GetMapping("/clients/{clientId}")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Historique des evaluations d'un client",
            description = "Liste sans le detail des facteurs, la plus recente d'abord. "
                    + "Le tableau `factors` est volontairement vide : utiliser "
                    + "GET /assessments/transactions/{transactionId} pour le detail.")
    @ApiResponse(responseCode = "200", description = "Historique retourne")
    public ResponseEntity<List<RiskAssessmentResponseDto>> getByClient(@PathVariable Long clientId) {
        return ResponseEntity.ok(riskEngineService.getClientAssessments(clientId));
    }
}