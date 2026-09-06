package com.copilote.antifraud.backend.exception;

import com.copilote.antifraud.backend.behavior.exception.ProfileNotAvailableException;
import com.copilote.antifraud.backend.beneficiary.exception.BeneficiaryNotFoundException;
import com.copilote.antifraud.backend.beneficiary.exception.InvalidBeneficiaryException;
import com.copilote.antifraud.backend.auth.exception.InvalidCredentialsException;
import com.copilote.antifraud.backend.client.exception.DuplicateResourceException;
import com.copilote.antifraud.backend.client.exception.ResourceNotFoundException;
import com.copilote.antifraud.backend.common.config.BusinessRuleException;
import com.copilote.antifraud.backend.risk.exception.RiskConfigurationException;
import com.copilote.antifraud.backend.user.exception.EmailAlreadyExistsException;
import com.copilote.antifraud.backend.user.exception.KeycloakUserAlreadyLinkedException;
import com.copilote.antifraud.backend.user.exception.UserCreationException;
import com.copilote.antifraud.backend.user.exception.UserNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(
            ResourceNotFoundException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.NOT_FOUND,
                ex.getMessage(),
                request,
                null
        );
    }

    /**
     * Profil comportemental ou transaction introuvable -> 404.
     *
     * Pourquoi ce handler est INDISPENSABLE : ProfileNotAvailableException porte
     * deja @ResponseStatus(NOT_FOUND), mais cette annotation n'est lue que par
     * le ResponseStatusExceptionResolver, que Spring consulte APRES
     * l'ExceptionHandlerExceptionResolver. Le @ExceptionHandler(Exception.class)
     * de cette meme classe gagne donc la course et renvoie un 500. Le front,
     * qui distingue « pas encore de profil » (etat vide normal) d'une vraie
     * panne sur le code HTTP, affichait une banniere rouge a la place de
     * l'invitation a lancer le calcul.
     */
    @ExceptionHandler(ProfileNotAvailableException.class)
    public ResponseEntity<ErrorResponse> handleProfileNotAvailable(
            ProfileNotAvailableException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.NOT_FOUND,
                ex.getMessage(),
                request,
                null
        );
    }

    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ErrorResponse> handleDuplicate(
            DuplicateResourceException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.CONFLICT,
                ex.getMessage(),
                request,
                null
        );
    }

    @ExceptionHandler(EmailAlreadyExistsException.class)
    public ResponseEntity<ErrorResponse> handleEmailAlreadyExists(
            EmailAlreadyExistsException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.CONFLICT,
                ex.getMessage(),
                request,
                null
        );
    }

    @ExceptionHandler(KeycloakUserAlreadyLinkedException.class)
    public ResponseEntity<ErrorResponse> handleKeycloakUserAlreadyLinked(
            KeycloakUserAlreadyLinkedException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.CONFLICT,
                ex.getMessage(),
                request,
                null
        );
    }

    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleUserNotFound(
            UserNotFoundException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.NOT_FOUND,
                ex.getMessage(),
                request,
                null
        );
    }

    @ExceptionHandler(InvalidCredentialsException.class)
    public ResponseEntity<ErrorResponse> handleInvalidCredentials(
            InvalidCredentialsException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.UNAUTHORIZED,
                ex.getMessage(),
                request,
                null
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(
            MethodArgumentNotValidException ex,
            HttpServletRequest request) {

        Map<String, String> fieldErrors = new HashMap<>();

        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            fieldErrors.put(
                    error.getField(),
                    error.getDefaultMessage()
            );
        }

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Validation failed",
                request,
                fieldErrors
        );
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoResourceFound(
            NoResourceFoundException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.NOT_FOUND,
                "Resource not found",
                request,
                null
        );
    }

    @ExceptionHandler(BeneficiaryNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleBeneficiaryNotFound(
            BeneficiaryNotFoundException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.NOT_FOUND,
                ex.getMessage(),
                request,
                null
        );
    }

    @ExceptionHandler(InvalidBeneficiaryException.class)
    public ResponseEntity<ErrorResponse> handleInvalidBeneficiary(
            InvalidBeneficiaryException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                ex.getMessage(),
                request,
                null
        );
    }

    @ExceptionHandler(UserCreationException.class)
    public ResponseEntity<ErrorResponse> handleUserCreation(
            UserCreationException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                ex.getMessage(),
                request,
                null
        );
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgument(
            IllegalArgumentException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                ex.getMessage(),
                request,
                null
        );
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(
            AccessDeniedException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.FORBIDDEN,
                "Access denied: you do not have permission to access this resource",
                request,
                null
        );
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneric(
            Exception ex,
            HttpServletRequest request) {

        ex.printStackTrace();

        return buildResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "An unexpected error occurred: " + ex.getMessage(),
                request,
                null
        );
    }

    private ResponseEntity<ErrorResponse> buildResponse(
            HttpStatus status,
            String message,
            HttpServletRequest request,
            Map<String, String> fieldErrors) {

        ErrorResponse error = ErrorResponse.builder()
                .timestamp(LocalDateTime.now())
                .status(status.value())
                .error(status.getReasonPhrase())
                .message(message)
                .path(request.getRequestURI())
                .fieldErrors(fieldErrors)
                .build();

        return ResponseEntity
                .status(status)
                .body(error);
    }

    /**
     * Configuration de risque incoherente -> 409.
     *
     * Meme piege que pour ProfileNotAvailableException : RiskConfigurationException
     * porte deja @ResponseStatus(CONFLICT), mais cette annotation n'est lue que par
     * le ResponseStatusExceptionResolver, que Spring consulte APRES
     * l'ExceptionHandlerExceptionResolver. Le @ExceptionHandler(Exception.class)
     * de cette classe gagne donc la course et renvoie un 500 « An unexpected error
     * occurred », en jetant le message francais explicatif. L'admin qui tente
     * d'activer une deuxieme regle du meme type recevait une erreur serveur au
     * lieu de savoir quoi corriger.
     */
    @ExceptionHandler(RiskConfigurationException.class)
    public ResponseEntity<ErrorResponse> handleRiskConfiguration(
            RiskConfigurationException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.CONFLICT,
                ex.getMessage(),
                request,
                null
        );
    }

    /**
     * Regle metier violee -> 400.
     *
     * Ce handler corrige un bug anterieur au module investigation.
     * BusinessRuleException porte @ResponseStatus(BAD_REQUEST) depuis le debut,
     * mais cette annotation n'est lue que par le ResponseStatusExceptionResolver,
     * consulte APRES l'ExceptionHandlerExceptionResolver. Le
     * @ExceptionHandler(Exception.class) de cette classe gagnait donc la course.
     *
     * Consequence concrete : toutes les regles metier du module beneficiary
     * renvoyaient un 500 « An unexpected error occurred » au lieu d'un 400.
     * « Beneficiary with RIB ... already exists » et « Beneficiary full name is
     * required » arrivaient au front comme des pannes serveur, leur message
     * explicatif noye dans le texte generique.
     *
     * Troisieme occurrence du meme piege, apres ProfileNotAvailableException et
     * RiskConfigurationException. Toute nouvelle exception metier de ce projet a
     * besoin de son handler explicite ICI : le @ResponseStatus seul ne suffira
     * jamais tant que le @ExceptionHandler(Exception.class) est present. Et ce
     * handler doit rester dans cette classe — un @ExceptionHandler place sur la
     * classe d'exception elle-meme n'est jamais scanne par Spring.
     */
    @ExceptionHandler(BusinessRuleException.class)
    public ResponseEntity<ErrorResponse> handleBusinessRule(
            BusinessRuleException ex,
            HttpServletRequest request) {

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                ex.getMessage(),
                request,
                null
        );
    }
}