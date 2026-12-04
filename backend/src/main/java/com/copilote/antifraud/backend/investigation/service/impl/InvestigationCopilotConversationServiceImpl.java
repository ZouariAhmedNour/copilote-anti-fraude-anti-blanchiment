package com.copilote.antifraud.backend.investigation.service.impl;

import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.common.groq.dto.GroqMessage;
import com.copilote.antifraud.backend.investigation.copilot.CopilotTurn;
import com.copilote.antifraud.backend.investigation.copilot.InvestigationCopilotService;
import com.copilote.antifraud.backend.investigation.copilot.config.InvestigationCopilotProperties;
import com.copilote.antifraud.backend.investigation.dto.response.CopilotAnswerResponseDto;
import com.copilote.antifraud.backend.investigation.dto.response.CopilotMessageDto;
import com.copilote.antifraud.backend.investigation.dto.response.CopilotStatusResponseDto;
import com.copilote.antifraud.backend.investigation.entity.InvestigationCase;
import com.copilote.antifraud.backend.investigation.entity.InvestigationMessage;
import com.copilote.antifraud.backend.investigation.enums.MessageRole;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseRepository;
import com.copilote.antifraud.backend.investigation.repository.InvestigationMessageRepository;
import com.copilote.antifraud.backend.investigation.service.InvestigationCopilotConversationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Conversation copilote : chargement de l'historique, appel du modele, ecriture
 * de la trace.
 *
 * <h2>Cette classe n'est PAS annotee {@code @Transactional} sur {@code ask}</h2>
 * <p>Un appel au modele dure de une a plusieurs secondes. Ouvrir une transaction
 * avant l'appel et la refermer apres immobiliserait une connexion du pool
 * pendant toute cette latence : avec dix analystes qui interrogent le copilote en
 * meme temps, dix connexions dorment en attendant un service externe, et les
 * requetes ordinaires du back-office commencent a attendre un pool epuise. Le
 * meme raisonnement gouverne {@code ManualScanServiceImpl}.</p>
 *
 * <h2>Rien n'est ecrit avant que le modele ait repondu</h2>
 * <p>L'ordre est : charger l'historique, appeler le modele, PUIS ecrire les
 * lignes du tour en un seul {@code saveAll}. L'ordre inverse — persister la
 * question d'abord — paraissait plus naturel et etait un piege : un appel en
 * echec laisserait en base une question orpheline, qui serait rejouee au modele a
 * chaque tour suivant comme un message utilisateur sans reponse. La conversation
 * accumulerait des questions fantomes que personne n'a jamais vues aboutir. Une
 * tentative en echec est tracee dans les logs applicatifs, pas dans la
 * conversation de l'analyste.</p>
 *
 * <p>Un seul {@code saveAll} suffit a rendre l'ecriture atomique : les
 * repositories Spring Data sont transactionnels par defaut, donc les lignes du
 * tour arrivent ensemble ou pas du tout. Il serait faux d'y voir une garantie
 * plus large — deux tours simultanes sur le meme dossier peuvent obtenir le meme
 * {@code turnIndex}. C'est accepte : {@code turnIndex} est un indice de
 * regroupement pour l'affichage, pas une cle. L'ordre d'affichage reste porte
 * par {@code id}, qui vient d'une sequence.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class InvestigationCopilotConversationServiceImpl
        implements InvestigationCopilotConversationService {

    private final InvestigationCopilotService copilotService;
    private final InvestigationCopilotProperties properties;
    private final InvestigationCaseRepository caseRepository;
    private final InvestigationMessageRepository messageRepository;

    // ==================================================================
    // Etat
    // ==================================================================

    @Override
    @Transactional(readOnly = true)
    public CopilotStatusResponseDto getStatus(Long caseId) {
        if (!caseRepository.existsById(caseId)) {
            throw new ResourceNotFoundException("Dossier d'investigation introuvable : " + caseId);
        }
        boolean available = copilotService.isAvailable();
        return CopilotStatusResponseDto.builder()
                .available(available)
                // Le modele n'est annonce que si le copilote peut servir : annoncer
                // un modele alors qu'aucune cle n'est configuree laisserait croire
                // que l'echec vient du fournisseur.
                .model(available ? copilotService.model() : null)
                .tools(copilotService.availableTools())
                .maxQuestionLength(properties.getMaxQuestionLength())
                .messageCount(messageRepository.countByCaseId(caseId))
                .build();
    }

    // ==================================================================
    // Question
    // ==================================================================

    @Override
    public CopilotAnswerResponseDto ask(Long caseId, String question, String author) {

        InvestigationCase kase = caseRepository.findById(caseId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Dossier d'investigation introuvable : " + caseId));

        List<GroqMessage> history = loadReplayableHistory(caseId);

        CopilotTurn turn = copilotService.ask(caseId, history, question);

        int turnIndex = nextTurnIndex(caseId);
        List<InvestigationMessage> rows = new ArrayList<>();

        rows.add(InvestigationMessage.builder()
                .caseId(caseId)
                .role(MessageRole.USER)
                .content(question)
                .author(author)
                .turnIndex(turnIndex)
                .build());

        for (CopilotTurn.ToolInvocation invocation : turn.toolInvocations()) {
            rows.add(InvestigationMessage.builder()
                    .caseId(caseId)
                    .role(MessageRole.TOOL)
                    .content(invocation.result())
                    .toolName(truncate(invocation.toolName(), 100))
                    .toolCallId(truncate(invocation.toolCallId(), 100))
                    .toolArguments(invocation.arguments())
                    .turnIndex(turnIndex)
                    .build());
        }

        rows.add(InvestigationMessage.builder()
                .caseId(caseId)
                .role(MessageRole.ASSISTANT)
                .content(turn.answer())
                .model(truncate(turn.model(), 100))
                .promptTokens(turn.promptTokens())
                .completionTokens(turn.completionTokens())
                .latencyMs(turn.latencyMs())
                .finishReason(truncate(turn.finishReason(), 30))
                .turnIndex(turnIndex)
                .build());

        List<InvestigationMessage> saved = messageRepository.saveAll(rows);

        /*
         * Le log porte des NOMS d'outils et des compteurs, jamais le contenu de la
         * question ni celui de la reponse. Une conversation d'investigation
         * contient des donnees clients ; les journaux applicatifs partent souvent
         * vers un agregateur dont le perimetre de conservation n'est pas celui de
         * la base metier.
         */
        log.info("Copilote : dossier {} ({}), tour {} par {} — {} outil(s) {}, "
                        + "{} appel(s) modele, {} ms, {} tokens",
                caseId, kase.getReference(), turnIndex, author,
                turn.toolInvocations().size(), turn.toolNames(),
                turn.rounds(), turn.latencyMs(), turn.totalTokens());

        return CopilotAnswerResponseDto.builder()
                .caseId(caseId)
                .turnIndex(turnIndex)
                .answer(turn.answer())
                .messages(saved.stream()
                        .sorted(Comparator.comparing(InvestigationMessage::getId))
                        .map(this::toDto)
                        .toList())
                .toolsUsed(turn.toolNames())
                .model(turn.model())
                .promptTokens(turn.promptTokens())
                .completionTokens(turn.completionTokens())
                .latencyMs(turn.latencyMs())
                .rounds(turn.rounds())
                .truncated(turn.truncated())
                .build();
    }

    // ==================================================================
    // Lecture
    // ==================================================================

    @Override
    @Transactional(readOnly = true)
    public List<CopilotMessageDto> getConversation(Long caseId) {
        if (!caseRepository.existsById(caseId)) {
            throw new ResourceNotFoundException("Dossier d'investigation introuvable : " + caseId);
        }
        return messageRepository.findByCaseIdOrderByIdAsc(caseId).stream()
                .map(this::toDto)
                .toList();
    }

    // ==================================================================
    // Purge
    // ==================================================================

    @Override
    @Transactional
    public int resetConversation(Long caseId, String author) {
        if (!caseRepository.existsById(caseId)) {
            throw new ResourceNotFoundException("Dossier d'investigation introuvable : " + caseId);
        }
        int deleted = messageRepository.deleteByCaseId(caseId);
        // Trace deliberee : effacer la conversation d'un dossier est une perte
        // d'information volontaire, elle doit laisser une marque ailleurs.
        log.warn("Copilote : conversation du dossier {} effacee par {} — {} ligne(s) supprimee(s)",
                caseId, author, deleted);
        return deleted;
    }

    // ==================================================================
    // Historique renvoye au modele
    // ==================================================================

    /**
     * Charge l'historique rejouable, dans l'ordre chronologique.
     *
     * <p>Seules les lignes {@code USER} et {@code ASSISTANT} sont rejouees — voir
     * {@code InvestigationMessageRepository#findReplayableByCaseId} pour le
     * detail : rejouer les lignes {@code TOOL} exposerait a un 400 du fournisseur
     * des que la troncature couperait entre un appel d'outil et son resultat.</p>
     *
     * <p>La requete lit du plus RECENT au plus ancien pour que la limite porte sur
     * la fin de la conversation, puis la liste est inversee : l'API attend un
     * ordre chronologique.</p>
     */
    private List<GroqMessage> loadReplayableHistory(Long caseId) {

        List<InvestigationMessage> rows = messageRepository.findReplayableByCaseId(
                caseId, PageRequest.of(0, properties.getHistoryMaxMessages()));

        List<GroqMessage> history = new ArrayList<>(rows.size());
        for (int i = rows.size() - 1; i >= 0; i--) {
            InvestigationMessage row = rows.get(i);
            String content = row.getContent() == null ? "" : row.getContent();
            if (content.isBlank()) {
                continue;
            }
            if (row.getRole() == MessageRole.USER) {
                history.add(GroqMessage.user(content));
            } else if (row.getRole() == MessageRole.ASSISTANT) {
                history.add(GroqMessage.assistant(content));
            }
        }
        return history;
    }

    private int nextTurnIndex(Long caseId) {
        Integer max = messageRepository.findMaxTurnIndex(caseId);
        return max == null ? 1 : max + 1;
    }

    // ==================================================================
    // Mapping
    // ==================================================================

    private CopilotMessageDto toDto(InvestigationMessage message) {
        return CopilotMessageDto.builder()
                .id(message.getId())
                .role(message.getRole())
                .content(message.getContent())
                .turnIndex(message.getTurnIndex())
                .toolName(message.getToolName())
                .toolArguments(message.getToolArguments())
                .author(message.getAuthor())
                .model(message.getModel())
                .promptTokens(message.getPromptTokens())
                .completionTokens(message.getCompletionTokens())
                .latencyMs(message.getLatencyMs())
                .finishReason(message.getFinishReason())
                .createdAt(message.getCreatedAt())
                .build();
    }

    /**
     * Coupe une valeur a la longueur de sa colonne.
     *
     * <p>{@code toolName}, {@code toolCallId}, {@code model} et
     * {@code finishReason} sont des colonnes bornees, et leurs valeurs viennent du
     * fournisseur. Un identifiant d'appel plus long que prevu dans une version
     * future de l'API ferait echouer l'insertion APRES un appel deja facture :
     * l'analyste perdrait sa reponse pour un champ de trace.</p>
     */
    private String truncate(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }
}
