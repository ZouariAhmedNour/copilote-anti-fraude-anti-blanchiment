package com.copilote.antifraud.backend.common.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.Components;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    private static final String BEARER_SCHEME_NAME = "bearerAuth";

    @Bean
    public OpenAPI customOpenAPI() {

        return new OpenAPI()
                .info(new Info()
                        .title("Copilote Anti-Fraud & Anti-Money Laundering API")
                        .version("1.0.0")
                        .description("""
                                REST API for the Copilote Anti-Fraud & 
                                Anti-Money Laundering platform.

                                This API provides backend services for:
                                - User management
                                - Client management
                                - Transaction management
                                - Fraud detection
                                - Anti-money laundering analysis
                                - Risk management

                                Authentication: obtain an access_token via POST /api/auth/login,
                                then click "Authorize" below and paste it (without "Bearer ").
                                """)
                        .contact(new Contact()
                                .name("Development Team"))
                        .license(new License()
                                .name("Project License")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_SCHEME_NAME))
                .components(new Components()
                        .addSecuritySchemes(BEARER_SCHEME_NAME, new SecurityScheme()
                                .name(BEARER_SCHEME_NAME)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")));
    }
}