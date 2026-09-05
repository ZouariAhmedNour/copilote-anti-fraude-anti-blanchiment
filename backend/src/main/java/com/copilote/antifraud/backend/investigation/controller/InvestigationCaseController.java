package com.copilote.antifraud.backend.investigation.controller;

import com.copilote.antifraud.backend.investigation.dto.request.AlertVerdictRequestDto;
import com.copilote.antifraud.backend.investigation.dto.request.CaseAssignRequestDto;
import com.copilote.antifraud.backend.investigation.dto.request.CaseStatusUpdateRequestDto;
import com.copilote.antifraud.backend.investigation.dto.request.ManualScanRequestDto;
import com.copilote.antifraud.backend.investigation.dto.response.CaseAlertResponseDto;
import com.copilote.antifraud.backend.investigation.dto.response.InvestigationCaseResponseDto;
import com.copilote.antifraud.backend.investigation.dto.response.InvestigationCaseSummaryDto;
import com.copilote.antifraud.backend.investigation.dto.response.ManualScanResponseDto;
import com.copilote.antifraud.backend.investigation.service.InvestigationCaseService;
import com.copilote.antifraud.backend.investigation.service.ManualScanService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Dossiers d'investigation : la file de travail de l'analyste et le detail d'un
 * dossier.
 *
 * <p><b>Roles.</b> Alignes sur ceux du module risk, a une exception pres :
 * {@code AGENT} est exclu partout. Un agent d'agence ouvre des comptes et saisit
 * des virements ; il n'a pas a lire les dossiers d'investigation ouverts sur les
 * clients qu'il recoit au guichet. Rappel : dans Keycloak les roles n'heritent
 * pas, un {@code SUPER_ADMIN} absent d'une expression prend un 403.</p>
 *
 * <h2>Il n'y a pas d'endpoint de CREATION de dossier</h2>
 * <p>Et il n'y en aura pas : un dossier n'existe que parce que des faits mesures
 * le justifient. Un {@code POST /cases} qui prendrait un {@code clientId} et un
 * titre permettrait de fabriquer des dossiers sans fait generateur, ce qui
 * viderait la piste d'audit de son sens.</p>
 *
 * <p>Ce que fait {@code POST /cases/clients/{clientId}/scan} est different, et
 * la nuance est le coeur de sa conception. Il ne cree pas un dossier : il passe
 * les transactions du client au moteur de risque, et le dossier nait — ou
 * s'enrichit — de ce que le moteur trouve. S'il ne trouve rien au-dessus du
 * seuil, l'endpoint repond 400 et aucun dossier n'est ouvert. L'analyste choisit
 * QUI est examine ; c'est le moteur, et lui seul, qui decide ce qui entre au
 * dossier.</p>
 *
 * <p>C'est aussi un chemin PROVISOIRE. Quand le module alerte sera livre, le
 * screening sera declenche en amont et les dossiers se constitueront seuls ; ce
 * scan restera comme outil de rattrapage.</p>
 */
@RestController
@RequestMapping("/api/v1/investigation/cases")
@RequiredArgsConstructor
@Tag(name = "Investigation - Dossiers",
        description = "Consultation et traitement des dossiers d'investigation")
@SecurityRequirement(name = "bearerAuth")
public class InvestigationCaseController {

    /** Lecture : tout le back-office metier, auditeur compris. */
    private static final String CAN_READ =
            "hasAnyRole('SUPER_ADMIN','ADMIN','ANALYST','SUPERVISOR','COMPLIANCE_OFFICER','AUDITOR')";

    /**
     * Ecriture : l'AUDITOR en est exclu. Son role est de constater l'etat des
     * dossiers, pas de les faire avancer.
     *
     * <p>Si tu veux un double regard sur la cloture — pratique courante en
     * LCB-FT — remplace {@code CAN_WRITE} par une constante restreinte a
     * {@code 'SUPER_ADMIN','ADMIN','SUPERVISOR','COMPLIANCE_OFFICER'} sur la
     * seule methode {@code updateStatus}, en laissant l'analyste poser les
     * verdicts.</p>
     */
    private static final String CAN_WRITE =
            "hasAnyRole('SUPER_ADMIN','ADMIN','ANALYST','SUPERVISOR','COMPLIANCE_OFFICER')";

    private final InvestigationCaseService caseService;
    private final ManualScanService manualScanService;

    // ==================================================================
    // Lecture
    // ==================================================================

    @GetMapping
    @PreAuthorize(CAN_READ)
    @Operation(summary = "File de travail : les dossiers non cloturés",
            description = "Dossiers OPEN, IN_REVIEW et ESCALATED, l'activite la plus grave "
                    + "d'abord. Le tri porte sur maxRiskScore et non sur priority : priority "
                    + "est stockee en VARCHAR, un tri decroissant dessus serait alphabetique. "
                    + "Sert l'index partiel idx_investigation_case_queue. Les alertes ne sont "
                    + "pas chargees : c'est une vue de liste, elle ne lit que les compteurs "
                    + "denormalises du dossier.")
    @ApiResponse(responseCode = "200", description = "File retournee")
    public ResponseEntity<List<InvestigationCaseSummaryDto>> getQueue(
            @RequestParam(name = "limit", defaultValue = "50") int limit) {
        return ResponseEntity.ok(caseService.getQueue(limit));
    }

    @GetMapping("/mine")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Mes dossiers en cours",
            description = "Dossiers vivants affectes a l'utilisateur authentifie. "
                    + "L'identite vient du jeton (preferred_username), jamais d'un parametre : "
                    + "sinon n'importe qui pourrait consulter la charge de n'importe qui.")
    @ApiResponse(responseCode = "200", description = "Liste retournee")
    public ResponseEntity<List<InvestigationCaseSummaryDto>> getMine(Authentication authentication) {
        return ResponseEntity.ok(caseService.getAssignedTo(authentication.getName()));
    }

    @GetMapping("/{caseId}")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Ouvrir un dossier",
            description = "Le dossier avec toutes ses alertes, leurs transactions et les "
                    + "verdicts poses. Les alertes sont chargees par UNE requete de projection "
                    + "qui joint la transaction et le beneficiaire : un dossier de trente "
                    + "alertes coute une requete, pas soixante et une.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Dossier trouve"),
            @ApiResponse(responseCode = "404", description = "Dossier inexistant")
    })
    public ResponseEntity<InvestigationCaseResponseDto> getCase(@PathVariable Long caseId) {
        return ResponseEntity.ok(caseService.getCase(caseId));
    }

    @GetMapping("/reference/{reference}")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Ouvrir un dossier par sa reference metier",
            description = "Recherche par la reference du type INV-2026-000042, celle qui figure "
                    + "dans les rapports et les courriers.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Dossier trouve"),
            @ApiResponse(responseCode = "404", description = "Reference inconnue")
    })
    public ResponseEntity<InvestigationCaseResponseDto> getByReference(@PathVariable String reference) {
        return ResponseEntity.ok(caseService.getCaseByReference(reference));
    }

    @GetMapping("/clients/{clientId}")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Historique des dossiers d'un client",
            description = "Tous statuts confondus, du plus recent au plus ancien. Un client peut "
                    + "avoir autant de dossiers CLOTURES que d'affaires passees, mais un seul "
                    + "dossier vivant a la fois — garanti par un index unique partiel.")
    @ApiResponse(responseCode = "200", description = "Historique retourne")
    public ResponseEntity<List<InvestigationCaseSummaryDto>> getClientCases(@PathVariable Long clientId) {
        return ResponseEntity.ok(caseService.getClientCases(clientId));
    }

    // ==================================================================
    // Constitution manuelle
    // ==================================================================

    @PostMapping("/clients/{clientId}/scan")
    @PreAuthorize(CAN_WRITE)
    @Operation(summary = "Scanner les transactions d'un client et constituer son dossier",
            description = """
                    Chemin PROVISOIRE, en attendant le module alerte.

                    Passe les N transactions les plus recentes du client au moteur de risque, \
                    retient celles qui declenchent une alerte ou qui atteignent `minRiskLevel`, \
                    et les rattache au dossier vivant du client — en l'ouvrant s'il n'en a pas.

                    **Ce n'est pas une creation de dossier.** L'analyste choisit QUI est examine, \
                    le moteur decide CE QUI entre au dossier. Si rien n'atteint le seuil, la \
                    reponse est 400 et aucun dossier n'est ouvert : un dossier vide polluerait \
                    la file de travail sans rien apporter.

                    **Idempotent** : relancer le scan ne cree ni dossier ni liaison en double. \
                    Les scores figes sont rafraichis, ce qui est le comportement voulu apres \
                    une retarification des regles.

                    **Non atomique**, volontairement : chaque transaction est evaluee dans sa \
                    propre transaction de base. Une erreur sur la quinzieme n'annule pas les \
                    quatorze precedentes, et le compte rendu dit laquelle a echoue.

                    **Operation lente.** Chaque transaction examinee coute une evaluation \
                    complete : lecture du profil comportemental, detection des ecarts, \
                    tarification des regles, ecriture. Compter environ 50 a 150 ms par \
                    transaction. Le plafond `investigation.manual-scan-max-transactions` \
                    (100 par defaut) evite l'expiration de la requete ; le drapeau `truncated` \
                    de la reponse signale que l'examen n'a pas ete exhaustif.

                    Le motif est obligatoire et se retrouve dans le champ `alertReason` des \
                    liaisons creees, prefixe `[SCAN MANUEL par ...]` pour les transactions que \
                    le moteur n'avait PAS jugees alertantes. C'est ce prefixe qui permettra, \
                    plus tard, de distinguer une detection automatique d'une peche manuelle.
                    """)
    @ApiResponses({
            @ApiResponse(responseCode = "200",
                    description = "Scan effectue : dossier ouvert ou alimente"),
            @ApiResponse(responseCode = "400",
                    description = "Scan desactive, motif manquant, client sans transaction, "
                            + "ou aucune transaction au-dessus du seuil"),
            @ApiResponse(responseCode = "404", description = "Client inexistant")
    })
    public ResponseEntity<ManualScanResponseDto> scanClient(
            @PathVariable Long clientId,
            @Valid @RequestBody ManualScanRequestDto request,
            Authentication authentication) {
        return ResponseEntity.ok(
                manualScanService.scanClient(clientId, request, authentication.getName()));
    }

    // ==================================================================
    // Traitement
    // ==================================================================

    @PatchMapping("/{caseId}/assignment")
    @PreAuthorize(CAN_WRITE)
    @Operation(summary = "Affecter un dossier a un analyste",
            description = "Un dossier au statut OPEN passe automatiquement en IN_REVIEW : "
                    + "un dossier affecte n'est plus « personne ne s'en occupe », et la file "
                    + "OPEN doit rester egale a ce qui attend vraiment.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Dossier affecte"),
            @ApiResponse(responseCode = "400", description = "Dossier cloture, ou destinataire vide"),
            @ApiResponse(responseCode = "404", description = "Dossier inexistant")
    })
    public ResponseEntity<InvestigationCaseResponseDto> assign(
            @PathVariable Long caseId,
            @Valid @RequestBody CaseAssignRequestDto request,
            Authentication authentication) {
        return ResponseEntity.ok(caseService.assign(caseId, request, authentication.getName()));
    }

    @PatchMapping("/{caseId}/status")
    @PreAuthorize(CAN_WRITE)
    @Operation(summary = "Faire avancer ou cloturer un dossier",
            description = "Une cloture exige une conclusion redigee tant que "
                    + "investigation.require-resolution-on-close est actif : une cloture sans "
                    + "justification ecrite n'a aucune valeur devant un controleur. "
                    + "Une reouverture echoue en 400 si le client a entre-temps un autre "
                    + "dossier en cours, puisqu'un seul dossier vivant par client est autorise.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Statut modifie"),
            @ApiResponse(responseCode = "400", description = "Transition refusee ou conclusion manquante"),
            @ApiResponse(responseCode = "404", description = "Dossier inexistant")
    })
    public ResponseEntity<InvestigationCaseResponseDto> updateStatus(
            @PathVariable Long caseId,
            @Valid @RequestBody CaseStatusUpdateRequestDto request,
            Authentication authentication) {
        return ResponseEntity.ok(caseService.updateStatus(caseId, request, authentication.getName()));
    }

    @PatchMapping("/{caseId}/alerts/{linkId}/verdict")
    @PreAuthorize(CAN_WRITE)
    @Operation(summary = "Qualifier une alerte du dossier",
            description = "Le verdict porte sur UNE alerte : un dossier de cinq virements "
                    + "nocturnes peut conclure a une fraude sur deux d'entre eux et a un faux "
                    + "positif sur les trois autres.\n\n"
                    + "`linkId` est l'identifiant de la LIAISON (le champ `id` d'une entree du "
                    + "tableau `alerts`), pas celui de l'alerte ni celui de la transaction.\n\n"
                    + "La reponse ne reporte que les champs de la liaison : montant, motif et "
                    + "beneficiaire restent nuls, le front les possede deja dans sa ligne.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Verdict enregistre"),
            @ApiResponse(responseCode = "404", description = "Dossier inexistant, ou alerte n'appartenant pas a ce dossier")
    })
    public ResponseEntity<CaseAlertResponseDto> setVerdict(
            @PathVariable Long caseId,
            @PathVariable Long linkId,
            @Valid @RequestBody AlertVerdictRequestDto request,
            Authentication authentication) {
        return ResponseEntity.ok(caseService.setVerdict(caseId, linkId, request, authentication.getName()));
    }
}