-- =====================================================================
-- TrustGuard - Module de profil comportemental
-- Snapshot materialise du comportement transactionnel par client.
--
-- IMPORTANT : renommez ce fichier en V<n> avec le prochain numero libre
-- de votre dossier db/migration (apres votre derniere migration existante).
-- Flyway applique les migrations dans l'ordre des versions ; un numero
-- deja utilise ou inferieur au dernier applique fera echouer le demarrage.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Table principale : un enregistrement (snapshot) par client
-- ---------------------------------------------------------------------
CREATE TABLE client_behavior_profile (
                                         id                        BIGSERIAL     PRIMARY KEY,
                                         client_id                 BIGINT        NOT NULL,

    -- Statistiques de montant (fenetre glissante)
                                         average_amount            NUMERIC(15, 2),
                                         median_amount             NUMERIC(15, 2),
                                         standard_deviation        NUMERIC(15, 2),
                                         min_amount                NUMERIC(15, 2),
                                         max_amount                NUMERIC(15, 2),
                                         percentile_95             NUMERIC(15, 2),
                                         percentile_99             NUMERIC(15, 2),
                                         total_amount              NUMERIC(19, 2),
                                         coefficient_variation     NUMERIC(10, 4),

    -- Rythme / frequence
                                         transaction_count         INTEGER       NOT NULL DEFAULT 0,
                                         transaction_count_month   NUMERIC(10, 2),
                                         avg_interval_hours        NUMERIC(12, 2),
                                         max_daily_count           INTEGER,

    -- Metadonnees de la fenetre de calcul
                                         window_days               INTEGER       NOT NULL,
                                         window_start              TIMESTAMP,
                                         window_end                TIMESTAMP,
                                         sample_size               INTEGER       NOT NULL DEFAULT 0,

                                         behavior_status           VARCHAR(30)   NOT NULL,
                                         last_updated              TIMESTAMP     NOT NULL,

                                         CONSTRAINT uq_behavior_profile_client UNIQUE (client_id),
                                         CONSTRAINT fk_behavior_profile_client
                                             FOREIGN KEY (client_id) REFERENCES client (id) ON DELETE CASCADE
);

CREATE INDEX idx_behavior_profile_status ON client_behavior_profile (behavior_status);

-- ---------------------------------------------------------------------
-- Pays habituels (table fille normalisee)
-- ---------------------------------------------------------------------
CREATE TABLE behavior_profile_country (
                                          id                BIGSERIAL      PRIMARY KEY,
                                          profile_id        BIGINT         NOT NULL,
                                          country           VARCHAR(100)   NOT NULL,
                                          occurrence_count  INTEGER        NOT NULL DEFAULT 0,
                                          share             NUMERIC(5, 4)  NOT NULL DEFAULT 0,
                                          first_seen        TIMESTAMP,
                                          last_seen         TIMESTAMP,
                                          usual             BOOLEAN        NOT NULL DEFAULT FALSE,

                                          CONSTRAINT uq_bpc_profile_country UNIQUE (profile_id, country),
                                          CONSTRAINT fk_bpc_profile
                                              FOREIGN KEY (profile_id) REFERENCES client_behavior_profile (id) ON DELETE CASCADE
);

CREATE INDEX idx_bpc_profile ON behavior_profile_country (profile_id);

-- ---------------------------------------------------------------------
-- Beneficiaires habituels (table fille normalisee)
-- On stocke uniquement l'identifiant + un libelle denormalise pour
-- l'explicabilite : pas de FK vers beneficiary afin de garder les
-- modules decouples (la suppression d'un beneficiaire ne doit pas
-- casser le snapshot comportemental).
-- ---------------------------------------------------------------------
CREATE TABLE behavior_profile_beneficiary (
                                              id                BIGSERIAL      PRIMARY KEY,
                                              profile_id        BIGINT         NOT NULL,
                                              beneficiary_id    BIGINT         NOT NULL,
                                              beneficiary_name  VARCHAR(150),
                                              occurrence_count  INTEGER        NOT NULL DEFAULT 0,
                                              share             NUMERIC(5, 4)  NOT NULL DEFAULT 0,
                                              first_seen        TIMESTAMP,
                                              last_seen         TIMESTAMP,
                                              usual             BOOLEAN        NOT NULL DEFAULT FALSE,

                                              CONSTRAINT uq_bpb_profile_beneficiary UNIQUE (profile_id, beneficiary_id),
                                              CONSTRAINT fk_bpb_profile
                                                  FOREIGN KEY (profile_id) REFERENCES client_behavior_profile (id) ON DELETE CASCADE
);

CREATE INDEX idx_bpb_profile ON behavior_profile_beneficiary (profile_id);

-- ---------------------------------------------------------------------
-- Heures habituelles (table fille normalisee) - heure du jour 0..23
-- ---------------------------------------------------------------------
CREATE TABLE behavior_profile_hour (
                                       id                BIGSERIAL      PRIMARY KEY,
                                       profile_id        BIGINT         NOT NULL,
                                       hour_of_day       INTEGER       NOT NULL,
                                       occurrence_count  INTEGER        NOT NULL DEFAULT 0,
                                       share             NUMERIC(5, 4)  NOT NULL DEFAULT 0,
                                       first_seen        TIMESTAMP,
                                       last_seen         TIMESTAMP,
                                       usual             BOOLEAN        NOT NULL DEFAULT FALSE,

                                       CONSTRAINT uq_bph_profile_hour UNIQUE (profile_id, hour_of_day),
                                       CONSTRAINT chk_bph_hour_range CHECK (hour_of_day BETWEEN 0 AND 23),
                                       CONSTRAINT fk_bph_profile
                                           FOREIGN KEY (profile_id) REFERENCES client_behavior_profile (id) ON DELETE CASCADE
);

CREATE INDEX idx_bph_profile ON behavior_profile_hour (profile_id);