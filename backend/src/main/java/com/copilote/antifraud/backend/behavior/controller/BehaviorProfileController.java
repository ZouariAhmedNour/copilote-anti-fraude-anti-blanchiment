package com.copilote.antifraud.backend.behavior.controller;

import com.copilote.antifraud.backend.risk.service.ClientRiskScoreService;

import com.copilote.antifraud.backend.behavior.dto.request.ProfileRebuildRequestDto;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorAnalysisResponseDto;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorProfileResponseDto;
import com.copilote.antifraud.backend.behavior.dto.response.BehaviorStatusCountDto;
import com.copilote.antifraud.backend.behavior.service.BehaviorAnalysisService;
import com.copilote.antifraud.backend.behavior.service.BehaviorProfileBatchService;
import com.copilote.antifraud.backend.behavior.service.BehaviorProfileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * API REST du module comportemental.
 *
 * <p>Les roles back-office consultent et recalculent les profils ; un client ne
 * peut lire que le sien via {@code /profiles/me}.</p>
 *
 * <p>Les expressions de securite sont regroupees dans deux constantes : la
 * lecture est ouverte a tout le back-office, l'ecriture (recalcul) est reservee
 * aux roles qui pilotent la surveillance. Le recalcul global reste sur
 * {@code ADMIN}/{@code SUPER_ADMIN} : c'est le seul appel dont le cout croit
 * avec le nombre de clients.</p>
 */
@RestController
@RequestMapping("/api/v1/behavior")
@RequiredArgsConstructor
@Tag(name = "Behavior", description = "Profil comportemental et detection d'ecarts transactionnels")
@SecurityRequirement(name = "bearerAuth")
public class BehaviorProfileController {

    /** Lecture : tout le back-office. */
    private static final String CAN_READ =
            "hasAnyRole('SUPER_ADMIN','ADMIN','ANALYST','SUPERVISOR','COMPLIANCE_OFFICER','AUDITOR','AGENT')";

    /** Recalcul d'un profil : les roles qui pilotent la surveillance. */
    private static final String CAN_REBUILD =
            "hasAnyRole('SUPER_ADMIN','ADMIN','ANALYST','SUPERVISOR','COMPLIANCE_OFFICER')";

    /** Recalcul global : seul appel dont le cout croit avec le parc client. */
    private static final String CAN_REBUILD_ALL = "hasAnyRole('SUPER_ADMIN','ADMIN')";

    private final BehaviorProfileService behaviorProfileService;
    private final BehaviorProfileBatchService behaviorProfileBatchService;
    private final BehaviorAnalysisService behaviorAnalysisService;
    private final ClientRiskScoreService clientRiskScoreService;

    // ==================================================================
    // Lecture
    // ==================================================================

    @GetMapping("/profiles/{clientId}")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Consulter le profil comportemental d'un client",
            description = """
                    Renvoie la baseline (statistiques de montant, rythme, habitudes) et le
                    resume de la zone recente : nombre de transactions, ecart maximal observe
                    et identifiant de la transaction la plus atypique.
                    """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profil trouve"),
            @ApiResponse(responseCode = "404", description = "Aucun profil disponible pour ce client")
    })
    public ResponseEntity<BehaviorProfileResponseDto> getProfile(@PathVariable Long clientId) {
        return ResponseEntity.ok(behaviorProfileService.getProfile(clientId));
    }

    @GetMapping("/profiles/me")
    @PreAuthorize("hasAnyRole('CLIENT','ANALYST','ADMIN','SUPER_ADMIN')")
    @Operation(summary = "Consulter son propre profil comportemental (client authentifie)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profil trouve"),
            @ApiResponse(responseCode = "404", description = "Aucun profil disponible")
    })
    public ResponseEntity<BehaviorProfileResponseDto> getMyProfile(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(behaviorProfileService.getProfileForKeycloakUser(jwt.getSubject()));
    }

    @GetMapping("/profiles/stats/status")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Repartition des profils par statut",
            description = """
                    Compteurs agreges cote base (un GROUP BY), pour les tuiles du tableau de
                    bord. Sans cet endpoint, le front devrait charger tous les profils pour
                    les compter lui-meme.
                    """)
    @ApiResponse(responseCode = "200", description = "Repartition calculee")
    public ResponseEntity<List<BehaviorStatusCountDto>> countByStatus() {
        return ResponseEntity.ok(behaviorProfileService.countByStatus());
    }

    // ==================================================================
    // Recalcul
    // ==================================================================

    @PostMapping("/profiles/{clientId}/rebuild")
    @PreAuthorize(CAN_REBUILD)
    @Operation(summary = "Recalculer le profil comportemental d'un client",
            description = """
                    Idempotent. Le corps de requete est optionnel : sans lui, la fenetre et la
                    duree de maturation configurees s'appliquent. `maturityDays` fixe la duree
                    de la zone recente, exclue de la baseline afin qu'une rafale d'attaque ne
                    puisse jamais se declarer elle-meme habituelle.
                    """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Profil recalcule"),
            @ApiResponse(responseCode = "400", description = "Parametres de fenetre invalides"),
            @ApiResponse(responseCode = "404", description = "Client introuvable")
    })
    public ResponseEntity<BehaviorProfileResponseDto> rebuildProfile(
            @PathVariable Long clientId,
            @Valid @RequestBody(required = false) ProfileRebuildRequestDto request) {

        Integer windowDays = request != null ? request.getWindowDays() : null;
        Integer maturityDays = request != null ? request.getMaturityDays() : null;
        BehaviorProfileResponseDto profile =
                behaviorProfileService.rebuildProfile(clientId, windowDays, maturityDays);

        // Le profil vient de changer : on re-evalue les transactions recentes avec
        // la nouvelle baseline. C'est ce qui produit les evaluations de risque, les
        // alertes et les notifications des transactions seedees en SQL, et qui
        // met a jour client.risk_score (jusque-la jamais ecrit).
        clientRiskScoreService.reassessRecentTransactions(clientId);
        return ResponseEntity.ok(profile);
    }

    @PostMapping("/profiles/rebuild-all")
    @PreAuthorize(CAN_REBUILD_ALL)
    @Operation(summary = "Recalculer le profil de tous les clients actifs",
            description = """
                    Traitement par lot, idempotent, une transaction par client : un client en
                    erreur n'emporte pas le lot. Seuls les clients ayant au moins une
                    transaction dans la fenetre sont traites. Retourne le nombre de profils
                    effectivement recalcules.
                    """)
    @ApiResponse(responseCode = "200", description = "Recalcul global termine")
    public ResponseEntity<Integer> rebuildAll(
            @Valid @RequestBody(required = false) ProfileRebuildRequestDto request) {

        Integer windowDays = request != null ? request.getWindowDays() : null;
        Integer maturityDays = request != null ? request.getMaturityDays() : null;
        return ResponseEntity.ok(behaviorProfileBatchService.rebuildAllProfiles(windowDays, maturityDays));
    }

    // ==================================================================
    // Analyse
    // ==================================================================

    @GetMapping("/analysis/transactions/{transactionId}")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Analyser une transaction contre la baseline de son client",
            description = """
                    Renvoie la liste des ecarts detectes, triee par gravite decroissante, un
                    score agrege 0..100 et la severite globale. Si la baseline est absente ou
                    trop courte, la reponse reste un 200 avec `profileAvailable = false` et une
                    raison lisible : une baseline vide n'est pas une erreur technique.
                    """)
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Analyse effectuee"),
            @ApiResponse(responseCode = "404", description = "Transaction introuvable")
    })
    public ResponseEntity<BehaviorAnalysisResponseDto> analyzeTransaction(@PathVariable Long transactionId) {
        return ResponseEntity.ok(behaviorAnalysisService.analyzeTransaction(transactionId));
    }
}