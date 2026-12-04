package com.copilote.antifraud.backend.risk.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Raised when the risk configuration would become inconsistent, e.g. activating
 * a second rule for a type that already has an active one, or a threshold range
 * whose bounds are inverted or overlapping.
 *
 * <p>Annotated with {@code @ResponseStatus} so it maps to HTTP 409 even if the
 * project's global exception handler does not know this module yet.</p>
 */
@ResponseStatus(HttpStatus.CONFLICT)
public class RiskConfigurationException extends RuntimeException {

    public RiskConfigurationException(String message) {
        super(message);
    }
}
