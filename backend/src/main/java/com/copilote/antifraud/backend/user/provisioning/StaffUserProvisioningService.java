package com.copilote.antifraud.backend.user.provisioning;

import com.copilote.antifraud.backend.alert.entity.Alert;
import com.copilote.antifraud.backend.alert.enums.AlertStatus;
import com.copilote.antifraud.backend.alert.repository.AlertRepository;
import com.copilote.antifraud.backend.enums.Role;
import com.copilote.antifraud.backend.enums.UserStatus;
import com.copilote.antifraud.backend.notification.enums.NotificationType;
import com.copilote.antifraud.backend.notification.service.NotificationService;
import com.copilote.antifraud.backend.user.entity.User;
import com.copilote.antifraud.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Cree la ligne {@code users} d'un membre du staff authentifie par Keycloak
 * mais absent de la base.
 *
 * <p>Sans cette ligne, le backend ne peut ni lui adresser de notification
 * (notifications.user_id -> users.id), ni le retrouver sur
 * {@code GET /notifications/me}. C'est le cas des comptes crees directement dans
 * la console Keycloak (seed manuel du SUPER_ADMIN, par exemple).</p>
 *
 * <p>A la creation, le nouvel utilisateur recoit aussi une notification pour
 * chaque alerte encore au statut NEW, pour ne pas manquer celles levees avant
 * son premier passage.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class StaffUserProvisioningService {

    /** Ordre de priorite quand le token porte plusieurs roles. */
    private static final List<Role> ROLE_PRIORITY = List.of(
            Role.SUPER_ADMIN, Role.ADMIN, Role.SUPERVISOR, Role.COMPLIANCE_OFFICER,
            Role.ANALYST, Role.AGENT, Role.AUDITOR);

    private static final Set<Role> ALERT_ROLES = Set.of(
            Role.SUPER_ADMIN, Role.ADMIN, Role.SUPERVISOR, Role.COMPLIANCE_OFFICER, Role.ANALYST);

    private static final int BACKFILL_LIMIT = 50;

    private final UserRepository userRepository;
    private final AlertRepository alertRepository;
    private final NotificationService notificationService;

    /** Comptes deja verifies depuis le demarrage : evite une requete SQL par appel HTTP. */
    private final Set<UUID> known = ConcurrentHashMap.newKeySet();

    @Transactional
    public void ensureStaffUser(Jwt jwt) {
        UUID keycloakId;
        try {
            keycloakId = UUID.fromString(jwt.getSubject());
        } catch (RuntimeException ex) {
            return;
        }
        if (known.contains(keycloakId)) {
            return;
        }

        Optional<Role> role = resolveRole(jwt);
        if (role.isEmpty()) {
            known.add(keycloakId); // client ou role inconnu : rien a provisionner
            return;
        }
        if (userRepository.existsByKeycloakUserId(keycloakId)) {
            known.add(keycloakId);
            return;
        }

        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            log.warn("Compte Keycloak {} sans email : provisionnement impossible", keycloakId);
            known.add(keycloakId);
            return;
        }
        if (userRepository.existsByEmail(email)) {
            log.warn("Un utilisateur {} existe deja avec un autre identifiant Keycloak : non modifie", email);
            known.add(keycloakId);
            return;
        }

        User user = User.builder()
                .keycloakUserId(keycloakId)
                .email(email)
                .firstName(nonBlank(jwt.getClaimAsString("given_name"), email.split("@")[0]))
                .lastName(nonBlank(jwt.getClaimAsString("family_name"), "-"))
                .role(role.get())
                .status(UserStatus.ACTIVE)
                .createdBy("keycloak-sync")
                .build();

        try {
            User saved = userRepository.saveAndFlush(user);
            known.add(keycloakId);
            log.info("Utilisateur staff provisionne depuis Keycloak : {} ({})", email, role.get());
            if (ALERT_ROLES.contains(role.get())) {
                backfillPendingAlerts(saved);
            }
        } catch (DataIntegrityViolationException race) {
            // Deux requetes simultanees du meme utilisateur : l'autre a gagne.
            known.add(keycloakId);
        }
    }

    private void backfillPendingAlerts(User user) {
        List<Alert> pending = alertRepository.findByStatus(
                AlertStatus.NEW,
                PageRequest.of(0, BACKFILL_LIMIT, Sort.by(Sort.Direction.DESC, "createdAt"))).getContent();
        for (Alert alert : pending) {
            notificationService.sendNotification(
                    user, alert, NotificationType.ALERT_CREATED,
                    "Nouvelle alerte détectée : " + alert.getReference(),
                    String.format("Alerte '%s' (Sévérité: %s, Score: %s) en attente d'attribution.",
                            alert.getTitle(), alert.getSeverity(), alert.getRiskScore()));
        }
        if (!pending.isEmpty()) {
            log.info("{} notification(s) d'alertes en attente envoyee(s) a {}", pending.size(), user.getEmail());
        }
    }

    @SuppressWarnings("unchecked")
    private Optional<Role> resolveRole(Jwt jwt) {
        Object realmAccess = jwt.getClaims().get("realm_access");
        if (!(realmAccess instanceof Map<?, ?> map) || !(map.get("roles") instanceof List<?> roles)) {
            return Optional.empty();
        }
        return ROLE_PRIORITY.stream()
                .filter(r -> ((List<Object>) roles).contains(r.name()))
                .findFirst();
    }

    private String nonBlank(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }
}
