package com.copilote.antifraud.backend.common.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    private static final String BEARER_SCHEME_NAME = "bearerAuth";

    @Bean
    public OpenAPI customOpenAPI() {

        return new OpenAPI()
                .info(new Info()
                        .title("Copilote Anti-Fraude & Anti-Blanchiment (AML/CFT) — Spécification OpenAPI")
                        .version("1.0.0")
                        .description("""
                                ### Plateforme Intelligente de Lutte Anti-Fraude & Blanchiment d'Argent (AML/CFT)
                                
                                Cette documentation Swagger décrit l'intégralité des APIs REST du backend **Copilote Anti-Fraude**,
                                couvrant l'ensemble du cycle de surveillance, détection, évaluation du risque, alertes et investigation :
                                
                                1. **Authentification (`/api/auth`)** : Gestion des sessions et obtention des jetons JWT Keycloak.
                                2. **Administration Utilisateurs (`/api/v1/users`)** : Gestion des comptes internes (Analystes, Superviseurs, Administrateurs).
                                3. **Gestion Clients (`/api/v1/clients`)** : Profils clients, conformité KYC et extraction OCR de cartes d'identité (CIN).
                                4. **Comptes Bancaires (`/api/v1/accounts`)** : Comptes courants/épargne, gestion des soldes et statuts.
                                5. **Bénéficiaires (`/api/v1/beneficiaries`)** : Carnet de bénéficiaires habituels vs nouveaux.
                                6. **Transactions (`/api/v1/transactions`)** : Exécution des virements avec analyse de risque asynchrone post-commit.
                                7. **Moteur de Risque AML (`/api/v1/risk/*`)** : Règles paramétrables, calcul de score de risque (0-100) et seuils d'alerte.
                                8. **Profil Comportemental (`/api/v1/behavior/*`)** : Baseline statistique par client, détection des anomalies de montant et de rythme.
                                9. **Alertes de Fraude (`/api/v1/alerts`)** : Déclenchement automatique, qualification, assignation et cycle de traitement.
                                10. **Dossiers d'Investigation (`/api/v1/investigation/*`)** : Regroupement des alertes par dossier client, audit et copilote conversationnel IA.
                                11. **Notifications (`/api/v1/notifications`)** : Diffusion temps réel (WebSocket + table d'historique) des alertes détectées.
                                
                                ---
                                #### Instructions d'Authentification Swagger :
                                1. Effectuez un appel à `POST /api/auth/login` avec vos identifiants.
                                2. Copiez la valeur du champ `access_token` retourné.
                                3. Cliquez sur le bouton vert **Authorize** en haut à droite et collez le jeton.
                                """)
                        .contact(new Contact()
                                .name("Équipe Développement & Conformité Copilote Anti-Fraude")
                                .email("compliance-tech@copilote-antifraud.com"))
                        .license(new License()
                                .name("Usage Interne Bancaire / Conforme FATF & BCT")))
                .servers(List.of(
                        new Server().url("http://localhost:8080").description("Serveur Local de Développement (Spring Boot)")
                ))

                .addSecurityItem(new SecurityRequirement().addList(BEARER_SCHEME_NAME))
                .components(new Components()
                        .addSecuritySchemes(BEARER_SCHEME_NAME, new SecurityScheme()
                                .name(BEARER_SCHEME_NAME)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Jeton d'accès JWT émis par Keycloak. Collez le token sans le préfixe 'Bearer '.")));
    }
}