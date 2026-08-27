package com.copilote.antifraud.backend.auth.security;

import org.springframework.security.oauth2.jwt.Jwt;

import java.util.List;
import java.util.UUID;

/**
 * Représentation simplifiée de l'utilisateur authentifié, dérivée du JWT Keycloak.
 * Usage typique dans un contrôleur :
 *   CurrentUser me = CurrentUser.from(jwt);
 * avec `@AuthenticationPrincipal Jwt jwt` en paramètre de la méthode.
 */
public record CurrentUser(
        UUID keycloakUserId,
        String email,
        String firstName,
        String lastName,
        List<String> roles
) {

    public static CurrentUser from(Jwt jwt) {
        UUID keycloakId = null;
        try {
            if (jwt.getSubject() != null) {
                keycloakId = UUID.fromString(jwt.getSubject());
            }
        } catch (IllegalArgumentException ignored) {
            // Subject is not a valid UUID (e.g. client credentials service account)
        }

        return new CurrentUser(
                keycloakId,
                jwt.getClaimAsString("email"),
                jwt.getClaimAsString("given_name"),
                jwt.getClaimAsString("family_name"),
                extractRoles(jwt)
        );
    }

    @SuppressWarnings("unchecked")
    private static List<String> extractRoles(Jwt jwt) {

        var realmAccess = jwt.getClaim("realm_access");

        if (realmAccess == null) {
            return List.of();
        }

        return (List<String>) ((java.util.Map<String, Object>) realmAccess).get("roles");
    }
}