package com.copilote.antifraud.backend.risk.controller;

import com.copilote.antifraud.backend.risk.dto.response.RiskAssessmentResponseDto;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Scoring endpoints: run the engine on a transaction and read the explanation.
 */
@RestController
@RequestMapping("/api/v1/risk/assessments")
@RequiredArgsConstructor
@Tag(name = "Risk - Scoring", description = "Calcul et consultation du score de risque explicable")
@SecurityRequirement(name = "bearerAuth")
public class RiskAssessmentController {

    private final RiskEngineService riskEngineService;

    @PostMapping("/transactions/{transactionId}")
    @PreAuthorize("hasAnyRole('ANALYST','ADMIN')")
    @Operation(summary = "Evaluer le risque d'une transaction",
            description = "Analyse comportementale, ponderation par les regles actives, puis persistance. "
                    + "Idempotent : rejouer l'appel met a jour l'evaluation existante au lieu de la dupliquer.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Evaluation effectuee et enregistree"),
            @ApiResponse(responseCode = "404", description = "Transaction introuvable")
    })
    public ResponseEntity<RiskAssessmentResponseDto> evaluate(@PathVariable Long transactionId) {
        return ResponseEntity.ok(riskEngineService.evaluateTransaction(transactionId));
    }

    @GetMapping("/transactions/{transactionId}")
    @PreAuthorize("hasAnyRole('ANALYST','ADMIN')")
    @Operation(summary = "Consulter l'evaluation d'une transaction",
            description = "Retourne le score, le niveau et le detail des facteurs avec leurs preuves.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Evaluation trouvee"),
            @ApiResponse(responseCode = "404", description = "Aucune evaluation pour cette transaction")
    })
    public ResponseEntity<RiskAssessmentResponseDto> getByTransaction(@PathVariable Long transactionId) {
        return ResponseEntity.ok(riskEngineService.getAssessmentByTransaction(transactionId));
    }

    @GetMapping("/clients/{clientId}")
    @PreAuthorize("hasAnyRole('ANALYST','ADMIN')")
    @Operation(summary = "Historique des evaluations d'un client",
            description = "Liste sans le detail des facteurs, la plus recente d'abord.")
    @ApiResponse(responseCode = "200", description = "Historique retourne")
    public ResponseEntity<List<RiskAssessmentResponseDto>> getByClient(@PathVariable Long clientId) {
        return ResponseEntity.ok(riskEngineService.getClientAssessments(clientId));
    }
}
