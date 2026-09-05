package com.copilote.antifraud.backend.common.config;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Regle metier violee par l'appelant : donnee incoherente, transition d'etat
 * interdite, invariant du domaine non respecte.
 *
 * <p><b>Ne pas mettre de @ExceptionHandler ici.</b> Spring ne scanne les
 * @ExceptionHandler que sur les beans @ControllerAdvice / @RestControllerAdvice
 * et sur les @Controller. Une classe d'exception n'est pas un bean : elle est
 * instanciee avec {@code new} par le code metier, le conteneur ne la voit
 * jamais. Un handler place ici serait du code mort, sans aucun avertissement au
 * demarrage. Le handler vit dans
 * {@code com.copilote.antifraud.backend.exception.GlobalExceptionHandler}.</p>
 *
 * <p>Le @ResponseStatus ci-dessous documente l'intention mais ne suffit PAS a
 * produire un 400 : il n'est lu que par le ResponseStatusExceptionResolver, que
 * Spring consulte apres l'ExceptionHandlerExceptionResolver. Tant que
 * GlobalExceptionHandler declare un @ExceptionHandler(Exception.class), c'est ce
 * dernier qui gagne la course. D'ou le handler dedie, indispensable.</p>
 */
@ResponseStatus(HttpStatus.BAD_REQUEST)
public class BusinessRuleException extends RuntimeException {

    public BusinessRuleException(String message) {
        super(message);
    }
}