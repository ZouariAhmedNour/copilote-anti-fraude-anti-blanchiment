package com.copilote.antifraud.backend.risk.controller;

import com.copilote.antifraud.backend.risk.dto.request.RiskLevelThresholdRequestDto;
import com.copilote.antifraud.backend.risk.dto.response.RiskLevelThresholdResponseDto;
import com.copilote.antifraud.backend.risk.service.RiskThresholdService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Administration of the score classification ranges (report section 8).
 */
@RestController
@RequestMapping("/api/v1/risk/thresholds")
@RequiredArgsConstructor
@Tag(name = "Risk - Seuils", description = "Seuils de classification du score de risque")
@SecurityRequirement(name = "bearerAuth")
public class RiskThresholdController {

    private final RiskThresholdService riskThresholdService;

    /** Lecture du catalogue : tout le back-office, pour comprendre un score. */
    private static final String CAN_READ =
            "hasAnyRole('SUPER_ADMIN','ADMIN','ANALYST','SUPERVISOR','COMPLIANCE_OFFICER','AUDITOR')";

    /** Retuner le moteur reste un acte d'administration. */
    private static final String CAN_ADMIN = "hasAnyRole('SUPER_ADMIN','ADMIN')";

    @GetMapping
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Lister les seuils de classification")
    @ApiResponse(responseCode = "200", description = "Seuils retournes, du plus bas au plus haut")
    public ResponseEntity<List<RiskLevelThresholdResponseDto>> getThresholds() {
        return ResponseEntity.ok(riskThresholdService.getThresholds());
    }

    @PutMapping("/{id}")
    @PreAuthorize(CAN_ADMIN)
    @Operation(summary = "Modifier les bornes d'un niveau",
            description = "Bornes incluses. Le chevauchement avec un autre niveau est refuse.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Seuil mis a jour"),
            @ApiResponse(responseCode = "404", description = "Seuil introuvable"),
            @ApiResponse(responseCode = "409", description = "Bornes invalides ou chevauchement")
    })
    public ResponseEntity<RiskLevelThresholdResponseDto> updateThreshold(
            @PathVariable Long id,
            @Valid @RequestBody RiskLevelThresholdRequestDto request) {
        return ResponseEntity.ok(riskThresholdService.updateThreshold(id, request));
    }
}
