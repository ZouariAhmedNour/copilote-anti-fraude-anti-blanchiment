package com.copilote.antifraud.backend.investigation.copilot.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Fournit un {@code com.fasterxml.jackson.databind.ObjectMapper} (Jackson 2)
 * au copilote.
 *
 * <h2>Pourquoi ce bean n'existe pas deja</h2>
 * <p>Spring Boot 4 est passe a Jackson 3 : l'auto-configuration fournit un
 * {@code tools.jackson.databind.ObjectMapper}, pas la version
 * {@code com.fasterxml.jackson}. Le second n'est present sur le classpath que
 * comme dependance transitive de springdoc-openapi (Swagger), sans bean Spring
 * associe.</p>
 *
 * <p>Le copilote (DTO {@code GroqChatRequest/Response/Tool/...}) est ecrit avec
 * les annotations {@code com.fasterxml.jackson.annotation}, compatibles avec
 * les deux implementations. Ce bean isole ne parse que les arguments d'outils
 * ({@code GroqToolCall.rawArguments()}) : une instance simple suffit, elle n'a
 * pas besoin des modules JavaTime enregistres automatiquement sur
 * l'ObjectMapper Jackson 3 de Spring, puisqu'aucun DTO du copilote ne porte de
 * {@code LocalDateTime}.</p>
 */
@Configuration
public class CopilotJacksonConfig {

    @Bean
    public ObjectMapper copilotObjectMapper() {
        return new ObjectMapper();
    }
}