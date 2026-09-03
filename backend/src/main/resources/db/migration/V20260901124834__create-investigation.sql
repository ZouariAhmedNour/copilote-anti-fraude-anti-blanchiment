-- =====================================================================
-- Module INVESTIGATION : dossiers d'analyse, alertes rattachees,
-- conversation avec le copilote.
--
-- Trois tables et une sequence. Le dossier n'est pas une vue calculee a
-- la volee sur risk_assessment : il porte des informations qu'aucune
-- requete ne peut reconstituer (statut, analyste assigne, verdict par
-- alerte, conclusion redigee, echanges avec le copilote). C'est le
-- livrable metier de l'analyste, pas un affichage.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Sequence des references lisibles : INV-2026-000042
--
-- Pourquoi une sequence et pas un COUNT(*)+1 : deux ouvertures
-- simultanees liraient le meme compteur et produiraient la meme
-- reference, que la contrainte unique rejetterait. nextval() est atomique
-- et ne rejoue jamais une valeur, meme apres ROLLBACK.
-- ---------------------------------------------------------------------
CREATE SEQUENCE investigation_case_ref_seq START WITH 1 INCREMENT BY 1;


-- ---------------------------------------------------------------------
-- 1. Le dossier
-- ---------------------------------------------------------------------
CREATE TABLE investigation_case (

                                    id                BIGSERIAL     PRIMARY KEY,

    -- Reference metier : ce que l'analyste cite dans un rapport ou un
    -- courrier. L'id technique ne sort jamais de l'application.
                                    reference         VARCHAR(30)   NOT NULL,

                                    client_id         BIGINT        NOT NULL,

                                    status            VARCHAR(30)   NOT NULL,
                                    priority          VARCHAR(20)   NOT NULL,

    -- Intitule genere a l'ouverture, reformulable par l'analyste.
                                    title             VARCHAR(255)  NOT NULL,

    -- ---------------------------------------------------------------
    -- Compteurs denormalises.
    --
    -- La liste des dossiers est l'ecran d'accueil de l'analyste : sans
    -- ces colonnes, chaque ligne demanderait un COUNT et un SUM sur
    -- investigation_case_alert. Meme choix que factor_count sur
    -- risk_assessment et usage_count sur beneficiary.
    --
    -- Invariant a preserver dans le service : alert_count est egal au
    -- nombre de lignes investigation_case_alert de ce dossier.
    -- ---------------------------------------------------------------
                                    alert_count       INTEGER       NOT NULL DEFAULT 0,

    -- NUMERIC(18,2) et non (15,2) comme bank_transaction.amount : une
    -- somme deborde la precision de ses termes.
                                    total_amount      NUMERIC(18,2) NOT NULL DEFAULT 0,

                                    max_risk_score    INTEGER       NOT NULL DEFAULT 0,
                                    max_risk_level    VARCHAR(20),

                                    first_alert_at    TIMESTAMP,
                                    last_alert_at     TIMESTAMP,

    -- Analyste en charge. VARCHAR et non FK vers users : la valeur est le
    -- preferred_username du jeton Keycloak, qui doit survivre a la
    -- suppression du compte pour que la piste d'audit tienne.
                                    assigned_to       VARCHAR(150),

    -- Conclusion redigee par l'analyste a la cloture.
                                    resolution        VARCHAR(1000),

                                    opened_at         TIMESTAMP     NOT NULL,
                                    closed_at         TIMESTAMP,
                                    updated_at        TIMESTAMP     NOT NULL,

                                    CONSTRAINT uq_investigation_case_reference UNIQUE (reference),

                                    CONSTRAINT fk_investigation_case_client
                                        FOREIGN KEY (client_id) REFERENCES client (id) ON DELETE CASCADE,

                                    CONSTRAINT ck_investigation_case_status CHECK (
                                        status IN ('OPEN', 'IN_REVIEW', 'ESCALATED', 'CLOSED_CONFIRMED', 'CLOSED_DISMISSED')
                                        ),

                                    CONSTRAINT ck_investigation_case_priority CHECK (
                                        priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')
                                        ),

    -- Un dossier clos porte forcement une date de cloture, et
    -- reciproquement. Empeche l'etat batard « clos sans date » que le
    -- front afficherait comme un dossier eternellement en cours.
                                    CONSTRAINT ck_investigation_case_closed_at CHECK (
                                        (status IN ('CLOSED_CONFIRMED', 'CLOSED_DISMISSED') AND closed_at IS NOT NULL)
                                            OR (status NOT IN ('CLOSED_CONFIRMED', 'CLOSED_DISMISSED') AND closed_at IS NULL)
                                        )
);

-- ---------------------------------------------------------------------
-- UN SEUL dossier vivant par client, garanti par la base.
--
-- C'est la traduction exacte de la regle : une alerte qui se declenche
-- rejoint le dossier ouvert du client s'il en existe un, sinon en ouvre
-- un nouveau. Sans cet index, deux alertes evaluees en parallele sur le
-- meme client ouvriraient deux dossiers concurrents, et aucune des deux
-- transactions ne verrait l'autre.
--
-- Index PARTIEL : il ne couvre que les trois statuts vivants. Un client
-- peut donc avoir autant de dossiers CLOTURES qu'il a d'affaires passees
-- dans son historique, ce qui est le comportement attendu.
--
-- Meme motif que uq_risk_rule_active_type (V20260827124635).
-- ---------------------------------------------------------------------
CREATE UNIQUE INDEX uq_investigation_case_open_client
    ON investigation_case (client_id)
    WHERE status IN ('OPEN', 'IN_REVIEW', 'ESCALATED');

CREATE INDEX idx_investigation_case_client   ON investigation_case (client_id);
CREATE INDEX idx_investigation_case_status   ON investigation_case (status);
CREATE INDEX idx_investigation_case_assigned ON investigation_case (assigned_to);

-- File de travail : les dossiers vivants, l'activite la plus grave d'abord.
--
-- On trie sur max_risk_score et NON sur priority : priority est stockee en
-- VARCHAR, donc « ORDER BY priority DESC » trierait alphabetiquement
-- (URGENT, MEDIUM, LOW, HIGH) et enterrerait les dossiers HIGH en fin de
-- file. La priorite n'etant qu'une etiquette derivee du score, trier sur
-- l'entier donne le bon ordre et discrimine a l'interieur d'une bande.

CREATE INDEX idx_investigation_case_queue
    ON investigation_case (max_risk_score DESC, last_alert_at DESC)
    WHERE status IN ('OPEN', 'IN_REVIEW', 'ESCALATED');


-- ---------------------------------------------------------------------
-- 2. Les alertes rattachees au dossier
-- ---------------------------------------------------------------------
CREATE TABLE investigation_case_alert (

                                          id             BIGSERIAL    PRIMARY KEY,

                                          case_id        BIGINT       NOT NULL,

    -- -----------------------------------------------------------------
    -- Identifiant de l'alerte, VOLONTAIREMENT SANS CLE ETRANGERE.
    --
    -- La table alert est developpee dans un autre lot. Poser une FK vers
    -- une table absente ferait echouer cette migration au demarrage.
    -- Meme choix, et meme raison, que risk_factor.rule_id qui reference
    -- risk_rule sans contrainte : la trace doit survivre a l'absence ou
    -- a la suppression de la cible.
    --
    -- NULLABLE : tant que le module alerte n'existe pas, l'adaptateur
    -- provisoire alimente cette colonne avec l'id du risk_assessment.
    -- -----------------------------------------------------------------
                                          alert_id       BIGINT,

    -- -----------------------------------------------------------------
    -- Ancre durable du rattachement.
    --
    -- Le jour ou la vraie table alert arrivera, ses identifiants ne
    -- seront pas ceux de risk_assessment et alert_id devra etre remappe.
    -- transaction_id, lui, ne changera jamais : c'est par lui qu'on
    -- retrouvera l'alerte correspondante. Sans cette colonne, le remap
    -- serait impossible et les dossiers pointeraient dans le vide.
    -- -----------------------------------------------------------------
                                          transaction_id BIGINT       NOT NULL,

    -- Score et niveau figes au rattachement. Non recalcules a la
    -- lecture, pour la meme raison que alert_triggered sur
    -- risk_assessment : le dossier doit temoigner de ce qui a ete decide
    -- au moment ou il a ete constitue.
                                          risk_score     INTEGER      NOT NULL,
                                          risk_level     VARCHAR(20)  NOT NULL,
                                          alert_reason   VARCHAR(500),

    -- Decision de l'analyste sur CETTE alerte. C'est la vraie sortie
    -- d'une investigation : un dossier peut melanger une fraude
    -- confirmee et quatre faux positifs.
                                          verdict        VARCHAR(30)  NOT NULL,
                                          verdict_note   VARCHAR(1000),
                                          verdict_by     VARCHAR(150),
                                          verdict_at     TIMESTAMP,

                                          linked_at      TIMESTAMP    NOT NULL,

    -- -----------------------------------------------------------------
    -- Une transaction n'appartient qu'a un seul dossier, pour toujours.
    --
    -- C'est ce qui rend le rejeu inoffensif : screenTransaction est
    -- idempotent et peut etre relance autant de fois qu'on veut. Sans
    -- cette contrainte, chaque rejeu rattacherait a nouveau la meme
    -- transaction et gonflerait alert_count. Avec, le listener detecte la
    -- ligne existante, rafraichit le score et s'arrete.
    --
    -- Consequence assumee : une transaction deja jugee dans un dossier
    -- clos ne rouvre pas de dossier si elle est reevaluee. L'analyste a
    -- tranche, sa decision n'est pas annulee par un recalcul.
    -- -----------------------------------------------------------------
                                          CONSTRAINT uq_investigation_case_alert_transaction UNIQUE (transaction_id),

                                          CONSTRAINT fk_investigation_case_alert_case
                                              FOREIGN KEY (case_id) REFERENCES investigation_case (id) ON DELETE CASCADE,

                                          CONSTRAINT fk_investigation_case_alert_transaction
                                              FOREIGN KEY (transaction_id) REFERENCES bank_transaction (id) ON DELETE CASCADE,

                                          CONSTRAINT ck_investigation_case_alert_verdict CHECK (
                                              verdict IN ('PENDING', 'CONFIRMED_FRAUD', 'FALSE_POSITIVE', 'INCONCLUSIVE')
                                              ),

                                          CONSTRAINT ck_investigation_case_alert_level CHECK (
                                              risk_level IN ('NORMAL', 'MEDIUM', 'HIGH', 'CRITICAL')
                                              )
);

CREATE INDEX idx_investigation_case_alert_case    ON investigation_case_alert (case_id);
CREATE INDEX idx_investigation_case_alert_alert   ON investigation_case_alert (alert_id);
CREATE INDEX idx_investigation_case_alert_verdict ON investigation_case_alert (verdict);


-- ---------------------------------------------------------------------
-- 3. La conversation avec le copilote
--
-- Persistee avec la trace des appels d'outils : en LCB-FT, une
-- recommandation produite par un modele doit pouvoir etre rejouee et
-- expliquee des mois plus tard. On garde donc non seulement ce que le
-- modele a repondu, mais quels outils il a appeles, avec quels arguments,
-- quel modele a servi et combien de jetons ont ete consommes.
-- ---------------------------------------------------------------------
CREATE TABLE investigation_message (

                                       id                BIGSERIAL    PRIMARY KEY,

                                       case_id           BIGINT       NOT NULL,

                                       role              VARCHAR(20)  NOT NULL,

    -- TEXT et non VARCHAR : une synthese de dossier peut etre longue, et
    -- tool_arguments porte du JSON de taille non bornee a priori.
                                       content           TEXT,

    -- -----------------------------------------------------------------
    -- Trace d'outillage.
    --
    -- Pour un message TOOL : tool_name, tool_call_id et tool_arguments
    -- decrivent l'appel dont ce message porte le resultat.
    -- Pour un message ASSISTANT : tool_calls porte le tableau JSON des
    -- appels demandes par le modele a ce tour.
    -- -----------------------------------------------------------------
                                       tool_name         VARCHAR(100),
                                       tool_call_id      VARCHAR(100),
                                       tool_arguments    TEXT,
                                       tool_calls        TEXT,

    -- Modele reellement utilise, pas celui configure : la configuration
    -- change, la trace doit dire ce qui a repondu ce jour-la.
                                       model             VARCHAR(100),
                                       prompt_tokens     INTEGER,
                                       completion_tokens INTEGER,
                                       latency_ms        INTEGER,
                                       finish_reason     VARCHAR(30),

    -- Auteur pour un message USER (preferred_username du jeton).
                                       author            VARCHAR(150),

    -- Numero d'echange. Une question d'analyste produit un message USER,
    -- N messages ASSISTANT/TOOL d'outillage, puis la reponse finale :
    -- tous partagent le meme turn_index, ce qui permet au front de
    -- replier la trace technique sous l'echange.
                                       turn_index        INTEGER      NOT NULL,

                                       created_at        TIMESTAMP    NOT NULL,

                                       CONSTRAINT fk_investigation_message_case
                                           FOREIGN KEY (case_id) REFERENCES investigation_case (id) ON DELETE CASCADE,

                                       CONSTRAINT ck_investigation_message_role CHECK (
                                           role IN ('SYSTEM', 'USER', 'ASSISTANT', 'TOOL')
                                           )
);

-- (case_id, id) et non (case_id) seul : l'historique est toujours lu
-- ordonne par id croissant pour un dossier donne. L'index couvre le tri.
CREATE INDEX idx_investigation_message_case ON investigation_message (case_id, id);
CREATE INDEX idx_investigation_message_turn ON investigation_message (case_id, turn_index);


-- ---------------------------------------------------------------------
-- Commentaires de table, lisibles depuis psql et les outils de schema.
-- ---------------------------------------------------------------------
COMMENT ON TABLE  investigation_case       IS 'Dossier d''investigation : agregat des alertes d''un client soumis a analyse';
COMMENT ON TABLE  investigation_case_alert IS 'Alerte rattachee a un dossier, avec le verdict de l''analyste';
COMMENT ON TABLE  investigation_message    IS 'Echange avec le copilote, trace d''appels d''outils incluse';
COMMENT ON COLUMN investigation_case_alert.alert_id IS 'Id de l''alerte du module alerte. Sans FK : table developpee dans un autre lot';
COMMENT ON COLUMN investigation_case_alert.transaction_id IS 'Ancre durable du rattachement, stable meme si alert_id doit etre remappe';