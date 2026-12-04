package com.copilote.antifraud.backend.auth.security;

import lombok.RequiredArgsConstructor;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

/**
 * Convertit un Jwt Keycloak validé en Authentication Spring Security,
 * en déléguant l'extraction des rôles à KeycloakJwtRolesConverter.
 *
 * Nom identique à org.springframework...JwtAuthenticationConverter par choix :
 * ce composant le remplace entièrement dans SecurityConfig, donc l'import
 * de la classe Spring n'est plus nécessaire ailleurs dans le module auth.
 */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final KeycloakJwtRolesConverter rolesConverter;

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        String principalName = jwt.getClaimAsString("preferred_username");
        if (principalName == null) {
            principalName = jwt.getSubject(); // fallback si le claim est absent (config Keycloak incomplète)
        }
        return new JwtAuthenticationToken(jwt, rolesConverter.convert(jwt), principalName);
    }
}