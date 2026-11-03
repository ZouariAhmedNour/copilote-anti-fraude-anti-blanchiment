package com.copilote.antifraud.backend.user.provisioning;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/** Declenche le provisionnement de la ligne users a chaque requete authentifiee (cout nul apres la 1re). */
@Slf4j
@Component
@RequiredArgsConstructor
public class StaffUserProvisioningInterceptor implements HandlerInterceptor {

    private final StaffUserProvisioningService provisioningService;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken jwtAuth) {
            try {
                provisioningService.ensureStaffUser(jwtAuth.getToken());
            } catch (RuntimeException ex) {
                // Ne jamais bloquer la requete metier pour un echec de synchronisation.
                log.warn("Provisionnement de l'utilisateur {} impossible : {}",
                        jwtAuth.getToken().getSubject(), ex.getMessage());
            }
        }
        return true;
    }
}
