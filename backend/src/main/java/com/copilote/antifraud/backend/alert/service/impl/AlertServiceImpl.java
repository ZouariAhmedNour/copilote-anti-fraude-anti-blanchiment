package com.copilote.antifraud.backend.alert.service.impl;

import com.copilote.antifraud.backend.alert.dto.request.AssignAlertRequestDto;
import com.copilote.antifraud.backend.alert.dto.request.CreateAlertRequestDto;
import com.copilote.antifraud.backend.alert.dto.request.UpdateAlertStatusDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertDetailResponseDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertResponseDto;
import com.copilote.antifraud.backend.alert.dto.response.AlertStatsDto;
import com.copilote.antifraud.backend.alert.entity.Alert;
import com.copilote.antifraud.backend.alert.entity.AlertAssignment;
import com.copilote.antifraud.backend.alert.enums.AlertSeverity;
import com.copilote.antifraud.backend.alert.enums.AlertStatus;
import com.copilote.antifraud.backend.alert.exception.AlertNotFoundException;
import com.copilote.antifraud.backend.alert.mapper.AlertMapper;
import com.copilote.antifraud.backend.alert.repository.AlertAssignmentRepository;
import com.copilote.antifraud.backend.alert.repository.AlertRepository;
import com.copilote.antifraud.backend.alert.service.AlertService;
import com.copilote.antifraud.backend.client.models.Client;
import com.copilote.antifraud.backend.client.repository.ClientRepository;
import com.copilote.antifraud.backend.enums.Role;
import com.copilote.antifraud.backend.enums.UserStatus;
import com.copilote.antifraud.backend.investigation.entity.InvestigationCase;
import com.copilote.antifraud.backend.investigation.entity.InvestigationCaseAlert;
import com.copilote.antifraud.backend.investigation.enums.InvestigationPriority;
import com.copilote.antifraud.backend.investigation.enums.InvestigationStatus;
import com.copilote.antifraud.backend.investigation.port.AlertSnapshot;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseAlertRepository;
import com.copilote.antifraud.backend.investigation.repository.InvestigationCaseRepository;
import com.copilote.antifraud.backend.investigation.service.InvestigationCaseService;
import com.copilote.antifraud.backend.notification.enums.NotificationType;
import com.copilote.antifraud.backend.notification.service.NotificationService;
import com.copilote.antifraud.backend.risk.enums.RiskLevel;
import com.copilote.antifraud.backend.transaction.entity.Transaction;
import com.copilote.antifraud.backend.transaction.repository.TransactionRepository;
import com.copilote.antifraud.backend.user.entity.User;
import com.copilote.antifraud.backend.user.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class AlertServiceImpl implements AlertService {

    private final AlertRepository alertRepository;
    private final AlertAssignmentRepository alertAssignmentRepository;
    private final ClientRepository clientRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final AlertMapper alertMapper;
    private final InvestigationCaseService investigationCaseService;
    private final InvestigationCaseAlertRepository investigationCaseAlertRepository;
    private final InvestigationCaseRepository investigationCaseRepository;

    private record CaseLinkInfo(Long caseId, String caseReference) {}

    private CaseLinkInfo findInvestigationCaseInfo(Alert alert) {
        if (alert.getTransaction() != null) {
            var linkOpt = investigationCaseAlertRepository.findByTransactionId(alert.getTransaction().getId());
            if (linkOpt.isPresent()) {
                Long caseId = linkOpt.get().getCaseId();
                var caseOpt = investigationCaseRepository.findById(caseId);
                if (caseOpt.isPresent()) {
                    return new CaseLinkInfo(caseId, caseOpt.get().getReference());
                }
            }
        }
        if (alert.getClient() != null) {
            var clientCaseOpt = investigationCaseRepository.findByClientIdAndStatusIn(
                    alert.getClient().getId(),
                    List.of(InvestigationStatus.OPEN, InvestigationStatus.IN_REVIEW, InvestigationStatus.ESCALATED)
            );
            if (clientCaseOpt.isPresent()) {
                return new CaseLinkInfo(clientCaseOpt.get().getId(), clientCaseOpt.get().getReference());
            }
        }
        return new CaseLinkInfo(null, null);
    }

    private String generateUniqueReference() {
        String datePart = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        int randomPart = ThreadLocalRandom.current().nextInt(1000, 9999);
        String ref = String.format("ALT-%s-%04d", datePart, randomPart);
        while (alertRepository.existsByReference(ref)) {
            randomPart = ThreadLocalRandom.current().nextInt(1000, 9999);
            ref = String.format("ALT-%s-%04d", datePart, randomPart);
        }
        return ref;
    }

    private static final List<Role> ALERT_RECIPIENT_ROLES =
            List.of(Role.SUPER_ADMIN, Role.ADMIN, Role.SUPERVISOR, Role.COMPLIANCE_OFFICER, Role.ANALYST);

    /**
     * Destinataires d'une alerte non assignee : tout le staff de supervision,
     * sauf les comptes explicitement SUSPENDED.
     *
     * <p>Avant, seul status = ACTIVE etait retenu, et aucune notification ne
     * partait quand les comptes du back-office n'avaient pas ce statut en base.
     * Si personne n'est trouve, on journalise l'etat reel des utilisateurs pour
     * que la cause soit visible dans la console.</p>
     */
    private List<User> resolveAlertRecipients() {
        List<User> recipients = userRepository.findByRoleIn(ALERT_RECIPIENT_ROLES).stream()
                .filter(u -> u.getStatus() != UserStatus.SUSPENDED)
                .toList();
        if (recipients.isEmpty()) {
            log.warn("Aucun destinataire pour la notification d'alerte (roles {}). Utilisateurs en base : {}",
                    ALERT_RECIPIENT_ROLES,
                    userRepository.findAll().stream()
                            .map(u -> u.getEmail() + "[" + u.getRole() + "/" + u.getStatus() + "]")
                            .toList());
        } else {
            log.info("Notification d'alerte envoyee a {} utilisateur(s) : {}", recipients.size(),
                    recipients.stream().map(User::getEmail).toList());
        }
        return recipients;
    }

    @Override
    public AlertResponseDto create(CreateAlertRequestDto dto) {
        Client client = null;
        if (dto.getClientId() != null) {
            client = clientRepository.findById(dto.getClientId()).orElse(null);
        }

        Transaction transaction = null;
        if (dto.getTransactionId() != null) {
            transaction = transactionRepository.findById(dto.getTransactionId()).orElse(null);
            if (client == null && transaction != null && transaction.getSourceAccount() != null) {
                client = transaction.getSourceAccount().getClient();
            }
        }

        User assignedTo = null;
        if (dto.getAssignedToId() != null) {
            assignedTo = userRepository.findById(dto.getAssignedToId()).orElse(null);
        }

        Alert alert = Alert.builder()
                .reference(generateUniqueReference())
                .title(dto.getTitle())
                .description(dto.getDescription())
                .severity(dto.getSeverity())
                .status(assignedTo != null ? AlertStatus.ASSIGNED : AlertStatus.NEW)
                .riskScore(dto.getRiskScore())
                .client(client)
                .transaction(transaction)
                .assignedTo(assignedTo)
                .build();

        Alert saved = alertRepository.save(alert);

        if (assignedTo != null) {
            AlertAssignment assignment = AlertAssignment.builder()
                    .alert(saved)
                    .assignedTo(assignedTo)
                    .assignedAt(LocalDateTime.now())
                    .reason("Assignation initiale")
                    .build();
            alertAssignmentRepository.save(assignment);

            notificationService.sendNotification(
                    assignedTo,
                    saved,
                    NotificationType.ALERT_ASSIGNED,
                    "Nouvelle alerte assignée : " + saved.getReference(),
                    String.format("L'alerte '%s' (Sévérité: %s, Score: %s) vous a été assignée.",
                            saved.getTitle(), saved.getSeverity(), saved.getRiskScore())
            );
        } else {
            List<User> staffUsers = resolveAlertRecipients();
            for (User staff : staffUsers) {
                notificationService.sendNotification(
                        staff,
                        saved,
                        NotificationType.ALERT_CREATED,
                        "Nouvelle alerte détectée : " + saved.getReference(),
                        String.format("Alerte '%s' (Sévérité: %s, Score: %s) en attente d'attribution.",
                                saved.getTitle(), saved.getSeverity(), saved.getRiskScore())
                );
            }
        }

        log.info("Alerte créée avec succès : ref={}", saved.getReference());
        return alertMapper.toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public AlertDetailResponseDto getById(UUID id) {
        Alert alert = alertRepository.findById(id)
                .orElseThrow(() -> new AlertNotFoundException(id));
        List<AlertAssignment> assignments = alertAssignmentRepository.findByAlertIdOrderByAssignedAtDesc(id);
        CaseLinkInfo caseInfo = findInvestigationCaseInfo(alert);
        return alertMapper.toDetailDto(alert, assignments, caseInfo.caseId(), caseInfo.caseReference());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AlertResponseDto> search(
            AlertStatus status,
            AlertSeverity severity,
            Long clientId,
            UUID assignedToId,
            String query,
            Pageable pageable) {

        Specification<Alert> spec = (root, q, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }

            if (severity != null) {
                predicates.add(cb.equal(root.get("severity"), severity));
            }

            if (clientId != null) {
                predicates.add(cb.equal(root.get("client").get("id"), clientId));
            }

            if (assignedToId != null) {
                predicates.add(cb.equal(root.get("assignedTo").get("id"), assignedToId));
            }

            if (query != null && !query.trim().isEmpty()) {
                String searchPattern = "%" + query.trim().toLowerCase() + "%";
                Predicate refMatch = cb.like(cb.lower(root.get("reference")), searchPattern);
                Predicate titleMatch = cb.like(cb.lower(root.get("title")), searchPattern);
                Predicate descMatch = cb.like(cb.lower(root.get("description")), searchPattern);
                predicates.add(cb.or(refMatch, titleMatch, descMatch));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return alertRepository.findAll(spec, pageable).map(alertMapper::toDto);
    }

    @Override
    public AlertDetailResponseDto assign(UUID id, AssignAlertRequestDto dto, UUID currentUserId) {
        Alert alert = alertRepository.findById(id)
                .orElseThrow(() -> new AlertNotFoundException(id));

        User newAssignee = userRepository.findById(dto.getAssignedToId())
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable : " + dto.getAssignedToId()));

        User assignedBy = currentUserId != null ? userRepository.findById(currentUserId).orElse(null) : null;

        List<AlertAssignment> existingAssignments = alertAssignmentRepository.findByAlertIdOrderByAssignedAtDesc(id);
        for (AlertAssignment existing : existingAssignments) {
            if (existing.getUnassignedAt() == null) {
                existing.setUnassignedAt(LocalDateTime.now());
                alertAssignmentRepository.save(existing);
            }
        }

        AlertAssignment newAssignment = AlertAssignment.builder()
                .alert(alert)
                .assignedTo(newAssignee)
                .assignedBy(assignedBy)
                .assignedAt(LocalDateTime.now())
                .reason(dto.getReason())
                .build();
        alertAssignmentRepository.save(newAssignment);

        alert.setAssignedTo(newAssignee);
        if (alert.getStatus() == AlertStatus.NEW) {
            alert.setStatus(AlertStatus.ASSIGNED);
        }
        Alert updated = alertRepository.save(alert);

        notificationService.sendNotification(
                newAssignee,
                updated,
                NotificationType.ALERT_ASSIGNED,
                "Alerte assignée : " + updated.getReference(),
                String.format("L'alerte '%s' vous a été attribuée pour analyse. Motif : %s",
                        updated.getTitle(), dto.getReason() != null ? dto.getReason() : "Aucun motif spécifié")
        );

        log.info("Alerte {} réassignée à {}", updated.getReference(), newAssignee.getEmail());
        List<AlertAssignment> updatedHistory = alertAssignmentRepository.findByAlertIdOrderByAssignedAtDesc(id);
        CaseLinkInfo caseInfo = findInvestigationCaseInfo(updated);
        return alertMapper.toDetailDto(updated, updatedHistory, caseInfo.caseId(), caseInfo.caseReference());
    }

    @Override
    public AlertDetailResponseDto updateStatus(UUID id, UpdateAlertStatusDto dto, UUID currentUserId) {
        Alert alert = alertRepository.findById(id)
                .orElseThrow(() -> new AlertNotFoundException(id));

        AlertStatus oldStatus = alert.getStatus();
        alert.setStatus(dto.getStatus());
        Alert updated = alertRepository.save(alert);

        if (dto.getStatus() == AlertStatus.ESCALATED) {
            triggerInvestigationForAlert(updated, dto.getComment());
        }

        if (alert.getAssignedTo() != null) {
            notificationService.sendNotification(
                    alert.getAssignedTo(),
                    updated,
                    NotificationType.ALERT_CREATED,
                    "Statut d'alerte mis à jour : " + updated.getReference(),
                    String.format("Le statut de l'alerte '%s' est passé de %s à %s. Commentaire : %s",
                            updated.getTitle(), oldStatus, dto.getStatus(), dto.getComment() != null ? dto.getComment() : "-")
            );
        }

        log.info("Alerte {} : statut changé de {} vers {}", updated.getReference(), oldStatus, dto.getStatus());
        List<AlertAssignment> history = alertAssignmentRepository.findByAlertIdOrderByAssignedAtDesc(id);
        CaseLinkInfo caseInfo = findInvestigationCaseInfo(updated);
        return alertMapper.toDetailDto(updated, history, caseInfo.caseId(), caseInfo.caseReference());
    }

    private void triggerInvestigationForAlert(Alert alert, String comment) {
        Long transactionId = alert.getTransaction() != null ? alert.getTransaction().getId() : null;
        Long clientId = alert.getClient() != null ? alert.getClient().getId() : null;
        Integer riskScore = alert.getRiskScore() != null ? alert.getRiskScore().intValue() : 75;
        RiskLevel riskLevel = switch (alert.getSeverity()) {
            case CRITICAL -> RiskLevel.CRITICAL;
            case HIGH -> RiskLevel.HIGH;
            case MEDIUM -> RiskLevel.MEDIUM;
            case LOW -> RiskLevel.NORMAL;
        };
        Long numericAlertId = Math.abs(alert.getId().getMostSignificantBits());
        String reason = comment != null && !comment.isBlank()
                ? comment
                : (alert.getDescription() != null ? alert.getDescription() : alert.getTitle());

        if (transactionId != null && clientId != null) {
            AlertSnapshot snapshot = new AlertSnapshot(
                    numericAlertId,
                    transactionId,
                    clientId,
                    riskScore,
                    riskLevel,
                    reason,
                    alert.getCreatedAt()
            );

            try {
                var outcome = investigationCaseService.registerAlert(snapshot);
                log.info("Alerte {} escaladée : dossier d'investigation {} {}", alert.getReference(), outcome.reference(),
                        outcome.caseCreated() ? "créé" : "rattaché");

                if (alert.getAssignedTo() != null) {
                    notificationService.sendNotification(
                            alert.getAssignedTo(),
                            alert,
                            NotificationType.INVESTIGATION_OPENED,
                            "Dossier d'investigation ouvert : " + outcome.reference(),
                            String.format("L'alerte '%s' a été escaladée vers le dossier %s. Le copilote IA d'investigation est prêt.",
                                    alert.getReference(), outcome.reference())
                    );
                }
            } catch (Exception ex) {
                log.error("Erreur lors de l'enregistrement de l'investigation pour l'alerte {}: {}", alert.getReference(), ex.getMessage());
            }
        } else if (clientId != null) {
            try {
                var existingCase = investigationCaseRepository.findByClientIdAndStatusIn(
                        clientId,
                        List.of(InvestigationStatus.OPEN, InvestigationStatus.IN_REVIEW, InvestigationStatus.ESCALATED)
                );
                InvestigationCase kase;
                boolean created = false;
                if (existingCase.isPresent()) {
                    kase = existingCase.get();
                    kase.setAlertCount(kase.getAlertCount() + 1);
                    if (riskScore > kase.getMaxRiskScore()) {
                        kase.setMaxRiskScore(riskScore);
                        kase.setMaxRiskLevel(riskLevel);
                    }
                    kase.setLastAlertAt(LocalDateTime.now());
                    investigationCaseRepository.save(kase);
                } else {
                    Long seq = investigationCaseRepository.nextReferenceSequence();
                    String ref = seq != null ? String.format("INV-2026-%06d", seq) : "INV-2026-" + System.currentTimeMillis();
                    kase = InvestigationCase.builder()
                            .reference(ref)
                            .clientId(clientId)
                            .status(InvestigationStatus.OPEN)
                            .priority(InvestigationPriority.fromRiskLevel(riskLevel))
                            .title("Client #" + clientId + " - alerte " + alert.getReference())
                            .alertCount(1)
                            .totalAmount(BigDecimal.ZERO)
                            .maxRiskScore(riskScore)
                            .maxRiskLevel(riskLevel)
                            .openedAt(LocalDateTime.now())
                            .build();
                    kase = investigationCaseRepository.save(kase);
                    created = true;
                }
                log.info("Alerte {} rattachée au dossier client {} (créé={})", alert.getReference(), kase.getReference(), created);

                if (alert.getAssignedTo() != null) {
                    notificationService.sendNotification(
                            alert.getAssignedTo(),
                            alert,
                            NotificationType.INVESTIGATION_OPENED,
                            "Dossier d'investigation : " + kase.getReference(),
                            String.format("L'alerte '%s' a été escaladée vers le dossier %s. Le copilote IA est prêt.",
                                    alert.getReference(), kase.getReference())
                    );
                }
            } catch (Exception ex) {
                log.error("Erreur lors du rattachement au dossier client pour l'alerte {}: {}", alert.getReference(), ex.getMessage());
            }
        } else {
            log.warn("Alerte {} escaladée mais aucun client ni transaction n'est rattaché pour ouvrir un dossier.", alert.getReference());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public AlertStatsDto getStats() {
        return AlertStatsDto.builder()
                .totalAlerts(alertRepository.count())
                .newAlerts(alertRepository.countByStatus(AlertStatus.NEW))
                .assignedAlerts(alertRepository.countByStatus(AlertStatus.ASSIGNED))
                .underReviewAlerts(alertRepository.countByStatus(AlertStatus.UNDER_REVIEW))
                .resolvedAlerts(alertRepository.countByStatus(AlertStatus.RESOLVED))
                .falsePositiveAlerts(alertRepository.countByStatus(AlertStatus.FALSE_POSITIVE))
                .escalatedAlerts(alertRepository.countByStatus(AlertStatus.ESCALATED))
                .criticalSeverityAlerts(alertRepository.countBySeverity(AlertSeverity.CRITICAL))
                .highSeverityAlerts(alertRepository.countBySeverity(AlertSeverity.HIGH))
                .build();
    }

    @Override
    public AlertResponseDto triggerFromTransaction(
            Long transactionId,
            String title,
            String reason,
            AlertSeverity severity,
            BigDecimal riskScore) {

        Transaction transaction = transactionRepository.findById(transactionId).orElse(null);
        Client client = null;
        if (transaction != null && transaction.getSourceAccount() != null) {
            client = transaction.getSourceAccount().getClient();
        }

        Alert alert = Alert.builder()
                .reference(generateUniqueReference())
                .title(title)
                .description(reason)
                .severity(severity != null ? severity : AlertSeverity.HIGH)
                .status(AlertStatus.NEW)
                .riskScore(riskScore != null ? riskScore : BigDecimal.valueOf(85.0))
                .client(client)
                .transaction(transaction)
                .build();

        Alert saved = alertRepository.save(alert);
        log.info("Alerte déclenchée automatiquement pour la transaction {} : ref={}", transactionId, saved.getReference());
        return alertMapper.toDto(saved);
    }
}
