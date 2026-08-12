package com.copilote.antifraud.backend.common.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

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
                                """)
                        .contact(new Contact()
                                .name("Development Team"))
                        .license(new License()
                                .name("Project License")));
    }
}