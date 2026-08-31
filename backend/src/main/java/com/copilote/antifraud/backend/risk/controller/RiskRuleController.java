package com.copilote.antifraud.backend.risk.controller;

import com.copilote.antifraud.backend.risk.dto.request.RiskRuleRequestDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskRuleResponseDto;
import com.copilote.antifraud.backend.risk.service.RiskRuleService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Administration of the configurable rule catalogue (report section 8): weights
 * and parameters change at runtime, without redeploy.
 */
@RestController
@RequestMapping("/api/v1/risk/rules")
@RequiredArgsConstructor
@Tag(name = "Risk - Regles", description = "Moteur de regles configurable : poids et parametres en base")
@SecurityRequirement(name = "bearerAuth")
public class RiskRuleController {

    private final RiskRuleService riskRuleService;

    /** Lecture du catalogue : tout le back-office, pour comprendre un score. */
    private static final String CAN_READ =
            "hasAnyRole('SUPER_ADMIN','ADMIN','ANALYST','SUPERVISOR','COMPLIANCE_OFFICER','AUDITOR')";

    /** Retuner le moteur reste un acte d'administration. */
    private static final String CAN_ADMIN = "hasAnyRole('SUPER_ADMIN','ADMIN')";

    @GetMapping
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Lister les regles de risque")
    @ApiResponse(responseCode = "200", description = "Catalogue retourne")
    public ResponseEntity<List<RiskRuleResponseDto>> getRules(
            @RequestParam(name = "activeOnly", defaultValue = "false") boolean activeOnly) {
        return ResponseEntity.ok(riskRuleService.getRules(activeOnly));
    }

    @GetMapping("/{id}")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Consulter une regle")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Regle trouvee"),
            @ApiResponse(responseCode = "404", description = "Regle introuvable")
    })
    public ResponseEntity<RiskRuleResponseDto> getRule(@PathVariable Long id) {
        return ResponseEntity.ok(riskRuleService.getRule(id));
    }

    @PostMapping
    @PreAuthorize(CAN_ADMIN)
    @Operation(summary = "Creer une regle de risque")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Regle creee"),
            @ApiResponse(responseCode = "409", description = "Nom deja pris ou regle active deja presente pour ce type")
    })
    public ResponseEntity<RiskRuleResponseDto> createRule(@Valid @RequestBody RiskRuleRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(riskRuleService.createRule(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize(CAN_ADMIN)
    @Operation(summary = "Modifier une regle (poids, parametres, activation)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Regle mise a jour"),
            @ApiResponse(responseCode = "404", description = "Regle introuvable"),
            @ApiResponse(responseCode = "409", description = "Conflit de nom ou de type actif")
    })
    public ResponseEntity<RiskRuleResponseDto> updateRule(@PathVariable Long id,
                                                          @Valid @RequestBody RiskRuleRequestDto request) {
        return ResponseEntity.ok(riskRuleService.updateRule(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize(CAN_ADMIN)
    @Operation(summary = "Supprimer une regle",
            description = "Les facteurs deja calcules conservent leur trace d'audit.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Regle supprimee"),
            @ApiResponse(responseCode = "404", description = "Regle introuvable")
    })
    public ResponseEntity<Void> deleteRule(@PathVariable Long id) {
        riskRuleService.deleteRule(id);
        return ResponseEntity.noContent().build();
    }
}
