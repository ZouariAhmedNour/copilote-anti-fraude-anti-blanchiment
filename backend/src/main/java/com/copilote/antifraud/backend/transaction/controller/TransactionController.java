package com.copilote.antifraud.backend.transaction.controller;

import com.copilote.antifraud.backend.auth.security.CurrentUser;
import com.copilote.antifraud.backend.transaction.dto.request.TransactionRequestDto;
import com.copilote.antifraud.backend.transaction.dto.response.TransactionResponseDto;
import com.copilote.antifraud.backend.transaction.service.TransactionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/transactions")
@RequiredArgsConstructor
@Tag(name = "Transactions", description = "Gestion des transactions bancaires, exécution des virements et consultation d'historique")
@SecurityRequirement(name = "bearerAuth")
public class TransactionController {

    private final TransactionService transactionService;

    // ============================================================
    // CREATE
    // ============================================================

    @PostMapping
    @PreAuthorize("hasAnyRole('CLIENT','ANALYST', 'ADMIN')")
    @Operation(
            summary = "Initier un virement bancaire",
            description = """
                    Effectue un virement bancaire depuis un compte source vers un compte ou bénéficiaire.
                    
                    Fonctionnalités :
                    - Contrôle de la propriété du compte source (un client ne peut débiter que ses propres comptes).
                    - Vérification de la disponibilité du solde et de la devise.
                    - Vérification automatique de la nouveauté du bénéficiaire et du pays de destination.
                    - Enregistrement immédiat de la transaction bancaire.
                    - Déclenchement automatique asynchrone de l'évaluation du risque comportemental et création d'une alerte si le score calculé dépasse le seuil configuré.
                    """
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Virement bancaire créé et complété avec succès"),
            @ApiResponse(responseCode = "400", description = "Données de transaction invalides ou RIB incorrect"),
            @ApiResponse(responseCode = "403", description = "Accès refusé : le compte source n'appartient pas au client authentifié"),
            @ApiResponse(responseCode = "404", description = "Compte source introuvable"),
            @ApiResponse(responseCode = "422", description = "Solde insuffisant pour exécuter le virement")
    })
    public ResponseEntity<TransactionResponseDto> create(
            @Valid @RequestBody TransactionRequestDto request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        CurrentUser me = CurrentUser.from(jwt);

        // Un CLIENT ne peut débiter que ses propres comptes.
        // Les rôles internes gardent la main sur n'importe quel compte.
        boolean privileged =
                me.roles().contains("ANALYST")
                        || me.roles().contains("ADMIN");

        if (!privileged) {
            transactionService.assertAccountOwnedBy(
                    request.getSourceAccountId(),
                    me.keycloakUserId()
            );
        }

        TransactionResponseDto response =
                transactionService.createTransaction(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // ============================================================
    // GET BY ID
    // ============================================================

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ANALYST','ADMIN','AUDITOR','SUPERVISOR','COMPLIANCE_OFFICER')")
    @Operation(
            summary = "Consulter une transaction par son ID",
            description = "Renvoie les informations détaillées d'une transaction bancaire à partir de son identifiant interne."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Transaction trouvée"),
            @ApiResponse(responseCode = "404", description = "Transaction introuvable avec cet identifiant")
    })
    public ResponseEntity<TransactionResponseDto> getById(
            @Parameter(description = "Identifiant unique de la transaction", example = "1", required = true)
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(
                transactionService.getTransactionById(id)
        );
    }

    // ============================================================
    // GET BY REFERENCE
    // ============================================================

    @GetMapping("/reference/{reference}")
    @PreAuthorize("hasAnyRole('ANALYST','ADMIN','AUDITOR','SUPERVISOR','COMPLIANCE_OFFICER')")
    @Operation(
            summary = "Consulter une transaction par sa référence métier",
            description = "Recherche et renvoie les détails d'une transaction à partir de sa référence unique (ex: TXN-1789042271420-7136)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Transaction trouvée"),
            @ApiResponse(responseCode = "404", description = "Aucune transaction associée à cette référence")
    })
    public ResponseEntity<TransactionResponseDto> getByReference(
            @Parameter(description = "Référence unique de la transaction", example = "TXN-1789042271420-7136", required = true)
            @PathVariable String reference
    ) {
        return ResponseEntity.ok(
                transactionService.getTransactionByReference(reference)
        );
    }

    // ============================================================
    // GET ALL
    // ============================================================

    @GetMapping
    @PreAuthorize("hasAnyRole('ANALYST','ADMIN','AUDITOR','SUPERVISOR','COMPLIANCE_OFFICER')")
    @Operation(
            summary = "Lister toutes les transactions",
            description = "Renvoie la liste paginée de l'ensemble des transactions du système. Réservé au staff d'audit et de conformité."
    )
    @ApiResponse(responseCode = "200", description = "Liste paginée des transactions retournée")
    public ResponseEntity<Page<TransactionResponseDto>> getAll(
            @ParameterObject Pageable pageable
    ) {
        return ResponseEntity.ok(
                transactionService.getAllTransactions(pageable)
        );
    }

    // ============================================================
    // GET BY CLIENT
    // ============================================================

    @GetMapping("/client/{clientId}")
    @PreAuthorize("hasAnyRole('ANALYST','ADMIN','AUDITOR','SUPERVISOR','COMPLIANCE_OFFICER')")
    @Operation(
            summary = "Lister les transactions d'un client",
            description = "Renvoie l'historique complet des transactions associées à tous les comptes d'un client spécifique (paginé)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Historique du client retourné"),
            @ApiResponse(responseCode = "404", description = "Client introuvable")
    })
    public ResponseEntity<Page<TransactionResponseDto>> getByClient(
            @Parameter(description = "Identifiant numérique du client", example = "1", required = true)
            @PathVariable Long clientId,
            @ParameterObject Pageable pageable
    ) {
        return ResponseEntity.ok(
                transactionService.getTransactionsByClient(clientId, pageable)
        );
    }

    // ============================================================
    // GET BY ACCOUNT
    // ============================================================

    @GetMapping("/account/{accountId}")
    @PreAuthorize("hasAnyRole('CLIENT','ANALYST','ADMIN','AUDITOR','SUPERVISOR','COMPLIANCE_OFFICER')")
    @Operation(
            summary = "Lister les débits/virements émis depuis un compte",
            description = "Renvoie l'historique des transactions émises dont le compte source correspond à l'identifiant renseigné."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Transactions du compte retournées"),
            @ApiResponse(responseCode = "404", description = "Compte introuvable")
    })
    public ResponseEntity<Page<TransactionResponseDto>> getByAccount(
            @Parameter(description = "Identifiant du compte bancaire source", example = "1", required = true)
            @PathVariable Long accountId,
            @ParameterObject Pageable pageable
    ) {
        return ResponseEntity.ok(
                transactionService.getTransactionsByAccount(accountId, pageable)
        );
    }

    // ============================================================
    // GET BY BENEFICIARY
    // ============================================================

    @GetMapping("/beneficiary/{beneficiaryId}")
    @PreAuthorize("hasAnyRole('ANALYST','ADMIN','AUDITOR','SUPERVISOR','COMPLIANCE_OFFICER')")
    @Operation(
            summary = "Lister les transactions vers un bénéficiaire",
            description = "Renvoie la liste des transactions envoyées vers un bénéficiaire spécifique."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Transactions vers ce bénéficiaire retournées"),
            @ApiResponse(responseCode = "404", description = "Bénéficiaire introuvable")
    })
    public ResponseEntity<Page<TransactionResponseDto>> getByBeneficiary(
            @Parameter(description = "Identifiant numérique du bénéficiaire", example = "7", required = true)
            @PathVariable Long beneficiaryId,
            @ParameterObject Pageable pageable
    ) {
        return ResponseEntity.ok(
                transactionService.getTransactionsByBeneficiary(beneficiaryId, pageable)
        );
    }

    // ============================================================
    // GET RECEIVED BY ACCOUNT
    // ============================================================

    @GetMapping("/account/{accountId}/received")
    @PreAuthorize("hasAnyRole('CLIENT', 'ANALYST', 'ADMIN')")
    @Operation(
            summary = "Lister les transactions reçues sur un compte (crédits)",
            description = "Renvoie la liste paginée des transactions reçues par ce compte (où le compte figure comme bénéficiaire)."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Transactions reçues retournées"),
            @ApiResponse(responseCode = "404", description = "Compte introuvable")
    })
    public ResponseEntity<Page<TransactionResponseDto>> getReceivedByAccount(
            @Parameter(description = "Identifiant du compte bancaire récepteur", example = "1", required = true)
            @PathVariable Long accountId,
            @ParameterObject Pageable pageable
    ) {
        return ResponseEntity.ok(
                transactionService.getTransactionsReceivedByAccount(accountId, pageable)
        );
    }

    // ============================================================
    // DELETE
    // ============================================================

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            summary = "Supprimer une transaction",
            description = "Supprime définitivement une transaction de la base de données. Action strictement réservée aux administrateurs."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Transaction supprimée avec succès"),
            @ApiResponse(responseCode = "404", description = "Transaction introuvable")
    })
    public ResponseEntity<Void> delete(
            @Parameter(description = "Identifiant de la transaction à supprimer", example = "1", required = true)
            @PathVariable Long id
    ) {
        transactionService.deleteTransaction(id);
        return ResponseEntity.noContent().build();
    }
}