-- =============================================================================
--  Module RISK : moteur de regles configurable + risk scoring explicable
-- -----------------------------------------------------------------------------
--  Rapport de conception, sections 6 / 8 / 9.2 / 9.3 / 13.
--
--  4 tables :
--    risk_rule             : catalogue des regles (poids en base, pas en dur)
--    risk_level_threshold  : bornes de classification, editables par l'admin
--    risk_assessment       : resultat du scoring d'une transaction (le RiskScore)
--    risk_factor           : detail explicable du score, une ligne par facteur
--
--  Types alignes sur les entites JPA (Integer -> INTEGER) pour passer
--  ddl-auto=validate sous Hibernate 7.
--
--  >>> Renommer le prefixe de version au prochain timestamp libre du projet.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1) Catalogue des regles
-- ---------------------------------------------------------------------------
CREATE TABLE risk_rule (
                           id          BIGSERIAL     PRIMARY KEY,
                           name        VARCHAR(100)  NOT NULL,
                           type        VARCHAR(30)   NOT NULL,
                           weight      INTEGER       NOT NULL,
                           parameters  VARCHAR(1000),
                           severity    VARCHAR(20)   NOT NULL,
                           active      BOOLEAN       NOT NULL DEFAULT TRUE,
                           created_at  TIMESTAMP     NOT NULL,
                           updated_at  TIMESTAMP     NOT NULL,
                           CONSTRAINT uq_risk_rule_name  UNIQUE (name),
                           CONSTRAINT ck_risk_rule_weight CHECK (weight BETWEEN 0 AND 100),
                           CONSTRAINT ck_risk_rule_type CHECK (type IN (
                                                                        'BASE_SCORE', 'BEHAVIOR_AMOUNT', 'NEW_BENEFICIARY', 'NEW_COUNTRY',
                                                                        'UNUSUAL_TIME', 'FREQUENCY_ANOMALY', 'BURST_ACTIVITY')),
                           CONSTRAINT ck_risk_rule_severity CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'))
);

CREATE INDEX idx_risk_rule_type_active ON risk_rule (type, active);

-- Invariant du moteur : au plus UNE regle active par type. Index partiel, ce qui
-- laisse autant de regles inactives que voulu pour l'historique/l'audit.
CREATE UNIQUE INDEX uq_risk_rule_active_type ON risk_rule (type) WHERE active;

COMMENT ON TABLE  risk_rule            IS 'Regles de risque configurables : poids et parametres modifiables sans redeploiement';
COMMENT ON COLUMN risk_rule.weight     IS 'Points ajoutes quand la regle se declenche, avant multiplicateur de gravite';
COMMENT ON COLUMN risk_rule.parameters IS 'Configuration cle=valeur;cle=valeur (multiplier_*, min_severity, et parametres documentaires)';

-- ---------------------------------------------------------------------------
-- 2) Seuils de classification
-- ---------------------------------------------------------------------------
CREATE TABLE risk_level_threshold (
                                      id          BIGSERIAL    PRIMARY KEY,
                                      level       VARCHAR(20)  NOT NULL,
                                      min_score   INTEGER      NOT NULL,
                                      max_score   INTEGER      NOT NULL,
                                      created_at  TIMESTAMP    NOT NULL,
                                      updated_at  TIMESTAMP    NOT NULL,
                                      CONSTRAINT uq_risk_threshold_level UNIQUE (level),
                                      CONSTRAINT ck_risk_threshold_level CHECK (level IN ('NORMAL', 'MEDIUM', 'HIGH', 'CRITICAL')),
                                      CONSTRAINT ck_risk_threshold_range CHECK (min_score >= 0 AND max_score <= 100 AND min_score <= max_score)
);

COMMENT ON TABLE risk_level_threshold IS 'Bornes incluses de chaque niveau de risque, editables par l administrateur';

-- ---------------------------------------------------------------------------
-- 3) Resultat du scoring (un par transaction : idempotence)
-- ---------------------------------------------------------------------------
CREATE TABLE risk_assessment (
                                 id                 BIGSERIAL    PRIMARY KEY,
                                 transaction_id     BIGINT       NOT NULL,
                                 client_id          BIGINT       NOT NULL,
                                 base_score         INTEGER      NOT NULL,
                                 total_score        INTEGER      NOT NULL,
                                 risk_level         VARCHAR(20)  NOT NULL,
                                 profile_available  BOOLEAN      NOT NULL,
                                 behavior_status    VARCHAR(30),
                                 factor_count       INTEGER      NOT NULL,
                                 evaluated_at       TIMESTAMP    NOT NULL,
                                 CONSTRAINT uq_risk_assessment_transaction UNIQUE (transaction_id),
                                 CONSTRAINT fk_risk_assessment_transaction FOREIGN KEY (transaction_id)
                                     REFERENCES bank_transaction (id) ON DELETE CASCADE,
                                 CONSTRAINT ck_risk_assessment_level CHECK (risk_level IN ('NORMAL', 'MEDIUM', 'HIGH', 'CRITICAL')),
                                 CONSTRAINT ck_risk_assessment_score CHECK (total_score >= 0 AND total_score <= 100)
);

CREATE INDEX idx_risk_assessment_client ON risk_assessment (client_id);
CREATE INDEX idx_risk_assessment_level  ON risk_assessment (risk_level);

COMMENT ON TABLE  risk_assessment                IS 'Score de risque calcule pour une transaction (RiskScore)';
COMMENT ON COLUMN risk_assessment.transaction_id IS 'Unique : rejouer une evaluation met a jour la ligne au lieu de la dupliquer';

-- ---------------------------------------------------------------------------
-- 4) Facteurs : l explication du score
-- ---------------------------------------------------------------------------
CREATE TABLE risk_factor (
                             id             BIGSERIAL     PRIMARY KEY,
                             assessment_id  BIGINT        NOT NULL,
                             rule_id        BIGINT,
                             type           VARCHAR(30)   NOT NULL,
                             description    VARCHAR(500)  NOT NULL,
                             points         INTEGER       NOT NULL,
                             evidence       VARCHAR(1000),
                             severity       VARCHAR(20)   NOT NULL,
                             created_at     TIMESTAMP     NOT NULL,
                             CONSTRAINT fk_risk_factor_assessment FOREIGN KEY (assessment_id)
                                 REFERENCES risk_assessment (id) ON DELETE CASCADE,
                             CONSTRAINT ck_risk_factor_severity CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'))
);

CREATE INDEX idx_risk_factor_assessment ON risk_factor (assessment_id);
CREATE INDEX idx_risk_factor_type       ON risk_factor (type);

-- Pas de FK vers risk_rule : une regle peut etre supprimee ou retunee alors que
-- le facteur doit continuer a temoigner de ce qui a ete applique (piste d audit).
COMMENT ON TABLE  risk_factor          IS 'Detail explicable du score : une ligne par facteur declenche, avec sa preuve';
COMMENT ON COLUMN risk_factor.rule_id  IS 'Regle appliquee, sans FK : conserve la trace meme si la regle est supprimee';
COMMENT ON COLUMN risk_factor.evidence IS 'Preuve brute cle=valeur, incluant le poids et le multiplicateur reellement utilises';

-- ---------------------------------------------------------------------------
-- 5) Seed : seuils par defaut (rapport section 6)
-- ---------------------------------------------------------------------------
INSERT INTO risk_level_threshold (level, min_score, max_score, created_at, updated_at) VALUES
                                                                                           ('NORMAL',    0,  30, now(), now()),
                                                                                           ('MEDIUM',   31,  60, now(), now()),
                                                                                           ('HIGH',     61,  80, now(), now()),
                                                                                           ('CRITICAL', 81, 100, now(), now());

-- ---------------------------------------------------------------------------
-- 6) Seed : regles par defaut (poids calibres sur les exemples du rapport)
-- ---------------------------------------------------------------------------
--  L exemple de la section 6 (25 + 30 + 20 + 18 = 93) se reproduit exactement
--  quand les signaux correspondants sortent en gravite HIGH (multiplicateur 1.0).
INSERT INTO risk_rule (name, type, weight, parameters, severity, active, created_at, updated_at) VALUES
                                                                                                     ('Score de base', 'BASE_SCORE', 25,
                                                                                                      NULL,
                                                                                                      'LOW', TRUE, now(), now()),

                                                                                                     ('Montant fortement inhabituel', 'BEHAVIOR_AMOUNT', 30,
                                                                                                      'window_days=90;z_medium=2;z_high=3;z_critical=5;multiplier_critical=1.25',
                                                                                                      'HIGH', TRUE, now(), now()),

                                                                                                     ('Nouveau beneficiaire', 'NEW_BENEFICIARY', 20,
                                                                                                      'observation_days=90',
                                                                                                      'HIGH', TRUE, now(), now()),

                                                                                                     ('Nouveau pays', 'NEW_COUNTRY', 18,
                                                                                                      'observation_days=90',
                                                                                                      'HIGH', TRUE, now(), now()),

                                                                                                     ('Horaire inhabituel', 'UNUSUAL_TIME', 10,
                                                                                                      'night_start=0;night_end=5',
                                                                                                      'MEDIUM', TRUE, now(), now()),

                                                                                                     ('Frequence inhabituelle', 'FREQUENCY_ANOMALY', 15,
                                                                                                      'window_hours=24;daily_multiplier=3;min_daily_count=3',
                                                                                                      'MEDIUM', TRUE, now(), now()),

                                                                                                     ('Activite rapprochee', 'BURST_ACTIVITY', 12,
                                                                                                      'window_minutes=10;min_count=5',
                                                                                                      'MEDIUM', TRUE, now(), now());