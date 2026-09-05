package com.copilote.antifraud.backend.investigation.controller;

import com.copilote.antifraud.backend.investigation.dto.request.CopilotAskRequestDto;
import com.copilote.antifraud.backend.investigation.dto.response.CopilotAnswerResponseDto;
import com.copilote.antifraud.backend.investigation.dto.response.CopilotMessageDto;
import com.copilote.antifraud.backend.investigation.dto.response.CopilotStatusResponseDto;
import com.copilote.antifraud.backend.investigation.service.InvestigationCopilotConversationService;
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
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Copilote conversationnel d'un dossier d'investigation.
 *
 * <h2>Le perimetre du copilote est l'URL, pas le prompt</h2>
 * <p>Le {@code caseId} du chemin est la SEULE source du perimetre. Aucun outil
 * n'accepte d'identifiant de dossier ou de client en parametre : le modele ne
 * peut donc pas elargir sa vue, meme si un texte qu'il lit le lui demande. C'est
 * important parce que le copilote lit des champs libres saisis par des clients
 * (le motif d'un virement, par exemple) : une consigne glissee dans un tel champ
 * est une tentative d'injection, et la seule defense qui tienne face a elle est
 * l'absence de capacite, pas une phrase du prompt systeme.</p>
 *
 * <h2>Pourquoi POSER une question est une ecriture</h2>
 * <p>{@code ask} exige {@code CAN_WRITE}, donc exclut l'{@code AUDITOR}, alors
 * qu'une question ressemble a une lecture. Deux raisons. D'abord un tour de
 * conversation ECRIT en base : la question, la trace des outils et la reponse
 * deviennent des lignes de la conversation du dossier, visibles par tous les
 * intervenants suivants. Ensuite il consomme un budget de tokens facture. Un role
 * defini comme strictement constatatif ne doit ni l'un ni l'autre. L'auditeur lit
 * en revanche l'historique complet : c'est meme le coeur de son travail, puisque
 * c'est la qu'il verifie sur quoi l'analyste s'est appuye.</p>
 *
 * <h2>Les constantes de role sont dupliquees, volontairement</h2>
 * <p>Elles reprennent celles de {@code InvestigationCaseController}. Les mettre en
 * commun creerait un couplage trompeur : le jour ou l'on voudra restreindre le
 * copilote — par exemple le reserver aux seuls analystes pendant une phase de
 * rodage — il faut pouvoir le faire sans toucher aux droits sur les dossiers.</p>
 */
@RestController
@RequestMapping("/api/v1/investigation/cases/{caseId}/copilot")
@RequiredArgsConstructor
@Tag(name = "Investigation - Copilote",
        description = "Assistant conversationnel adosse aux donnees d'un dossier")
@SecurityRequirement(name = "bearerAuth")
public class InvestigationCopilotController {

    /** Lecture de la conversation : tout le back-office metier, auditeur compris. */
    private static final String CAN_READ =
            "hasAnyRole('SUPER_ADMIN','ADMIN','ANALYST','SUPERVISOR','COMPLIANCE_OFFICER','AUDITOR')";

    /** Poser une question : ecrit en base et consomme des tokens. AUDITOR exclu. */
    private static final String CAN_ASK =
            "hasAnyRole('SUPER_ADMIN','ADMIN','ANALYST','SUPERVISOR','COMPLIANCE_OFFICER')";

    /**
     * Effacer la conversation : plus restreint que le reste.
     *
     * <p>La conversation fait partie de ce qui documente le raisonnement suivi sur
     * un dossier. La supprimer n'est pas une correction de confort, c'est une
     * perte volontaire de piste d'audit : l'analyste qui a mene le dossier n'est
     * pas la bonne personne pour en decider seul.</p>
     */
    private static final String CAN_RESET =
            "hasAnyRole('SUPER_ADMIN','ADMIN','SUPERVISOR','COMPLIANCE_OFFICER')";

    private final InvestigationCopilotConversationService conversationService;

    @GetMapping("/status")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Le copilote est-il disponible sur ce dossier ?",
            description = """
                    A appeler avant d'afficher la zone de saisie. Renvoie la disponibilite, \
                    le modele configure, les outils que le modele peut appeler, la longueur \
                    maximale d'une question et le nombre de messages deja echanges.

                    `available: false` signifie qu'aucune cle d'API n'est configuree ou que \
                    `copilot.groq.enabled` est a false — pas qu'une panne est en cours. Le front \
                    doit alors desactiver la saisie plutot que d'envoyer une question vouee au 503.

                    Aucun secret ne transite par cette reponse : la cle d'API n'y figure pas, \
                    meme masquee.""")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Etat retourne"),
            @ApiResponse(responseCode = "404", description = "Dossier inexistant")
    })
    public ResponseEntity<CopilotStatusResponseDto> getStatus(@PathVariable Long caseId) {
        return ResponseEntity.ok(conversationService.getStatus(caseId));
    }

    @GetMapping("/messages")
    @PreAuthorize(CAN_READ)
    @Operation(summary = "Conversation complete du dossier",
            description = """
                    Toutes les lignes, du plus ancien au plus recent, y compris les lignes \
                    `TOOL`. Ces dernieres portent le resultat BRUT de chaque outil appele : \
                    c'est la piece justificative de la reponse du modele. Un analyste qui doute \
                    d'un chiffre doit pouvoir deplier la donnee que le copilote avait sous les \
                    yeux, sinon le copilote devient un oracle — exactement l'usage a eviter \
                    quand une decision doit se justifier devant un regulateur.

                    Les lignes d'un meme echange partagent le meme `turnIndex`, ce qui permet \
                    au front de replier la trace sous la bonne reponse.""")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Conversation retournee"),
            @ApiResponse(responseCode = "404", description = "Dossier inexistant")
    })
    public ResponseEntity<List<CopilotMessageDto>> getMessages(@PathVariable Long caseId) {
        return ResponseEntity.ok(conversationService.getConversation(caseId));
    }

    @PostMapping("/ask")
    @PreAuthorize(CAN_ASK)
    @Operation(summary = "Poser une question au copilote sur ce dossier",
            description = """
                    Joue un tour de conversation complet : le modele peut appeler jusqu'a \
                    `investigation.copilot.max-tool-rounds` sequences d'outils avant de repondre. \
                    La reponse contient le texte, la trace des outils appeles et les compteurs \
                    de tokens.

                    **Operation lente** : compter une a plusieurs secondes, davantage si le \
                    modele enchaine plusieurs tours d'outils. Aucune transaction de base n'est \
                    tenue pendant l'appel.

                    **Rien n'est ecrit si l'appel echoue.** La question n'est persistee qu'apres \
                    une reponse obtenue, avec la trace et la reponse, en une seule ecriture. Une \
                    tentative en echec ne laisse donc pas de question orpheline dans la \
                    conversation.

                    **Donnees transmises au modele** : uniquement les resultats des outils, \
                    pseudonymises — identifiants numeriques, jamais de nom de personne, jamais \
                    de RIB. L'historique rejoue au modele est borne par \
                    `investigation.copilot.history-max-messages` et ne contient que les \
                    questions et les reponses, pas les resultats d'outils des tours precedents : \
                    le modele rappelle ses outils, donc travaille sur des donnees fraiches.

                    Un `finishReason` a `length` et `truncated: true` signalent une reponse \
                    coupee par le plafond de tokens : elle doit etre presentee comme incomplete.""")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Reponse du copilote"),
            @ApiResponse(responseCode = "400", description = "Question vide ou trop longue"),
            @ApiResponse(responseCode = "404", description = "Dossier inexistant"),
            @ApiResponse(responseCode = "503",
                    description = "Copilote desactive, cle d'API absente ou refusee, "
                            + "quota atteint, ou fournisseur injoignable")
    })
    public ResponseEntity<CopilotAnswerResponseDto> ask(
            @PathVariable Long caseId,
            @Valid @RequestBody CopilotAskRequestDto request,
            Authentication authentication) {
        return ResponseEntity.ok(conversationService.ask(
                caseId, request.getQuestion(), authentication.getName()));
    }

    @DeleteMapping("/messages")
    @PreAuthorize(CAN_RESET)
    @Operation(summary = "Effacer la conversation du dossier",
            description = "Supprime toutes les lignes de conversation du dossier. Le dossier, "
                    + "ses alertes et ses verdicts ne sont pas touches. Operation tracee dans "
                    + "les logs applicatifs avec l'identite de son auteur.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Conversation effacee"),
            @ApiResponse(responseCode = "404", description = "Dossier inexistant")
    })
    public ResponseEntity<Map<String, Object>> resetMessages(
            @PathVariable Long caseId,
            Authentication authentication) {
        int deleted = conversationService.resetConversation(caseId, authentication.getName());
        return ResponseEntity.ok(Map.of("caseId", caseId, "deleted", deleted));
    }
}
