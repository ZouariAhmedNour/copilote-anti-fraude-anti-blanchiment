-- =====================================================================
-- TrustGuard - Module comportemental v2 : baseline decalee + maturation
--
-- Numero choisi pour passer APRES V20260827124635__create-risk-engine.sql,
-- derniere migration appliquee. Flyway refuse une version inferieure au
-- dernier cran applique : si vous avez ajoute d'autres migrations depuis,
-- renumerotez ce fichier au-dela de la plus recente.
--
-- Migration additive : aucune colonne existante n'est supprimee ni renommee,
-- aucune donnee n'est perdue. Les profils deja calcules restent lisibles et
-- seront enrichis au premier recalcul.
--
-- ORDRE DES OPERATIONS -- important : les colonnes d'abord, la reprise des
-- lignes existantes ensuite, les contraintes CHECK en DERNIER. PostgreSQL
-- valide une contrainte contre les lignes deja presentes au moment ou on
-- l'ajoute : posee avant l'UPDATE, chacune des deux contraintes ci-dessous
-- ferait echouer la migration sur des donnees pourtant legitimes.
-- =====================================================================


-- =====================================================================
-- ETAPE 1 - Nouvelles colonnes
-- =====================================================================

-- ---------------------------------------------------------------------
-- Profil : dispersion robuste, repartition, resume de la zone recente
--
-- mad_amount : ecart absolu median. C'est la mesure de dispersion qui remplace
-- l'ecart-type dans la detection des montants anormaux. L'ecart-type se calcule
-- a partir de la moyenne : les valeurs extremes qu'on cherche a detecter le
-- gonflent, et se dissimulent donc derriere lui. Mediane et MAD ne bougent
-- pratiquement pas quand une minorite de valeurs explose.
--
-- recent_* : photographie de la zone recente, celle qui est EXCLUE de la
-- baseline. Le front peut afficher "5 operations ces 7 derniers jours, dont une
-- a 94/100 d'ecart" sans rejouer l'analyse transaction par transaction.
-- ---------------------------------------------------------------------
ALTER TABLE client_behavior_profile
    ADD COLUMN mad_amount                  NUMERIC(15, 2),
    ADD COLUMN observed_days               INTEGER,
    ADD COLUMN distinct_country_count      INTEGER,
    ADD COLUMN distinct_beneficiary_count  INTEGER,
    ADD COLUMN night_share                 NUMERIC(5, 4),
    ADD COLUMN weekend_share               NUMERIC(5, 4),
    ADD COLUMN recent_transaction_count    INTEGER       NOT NULL DEFAULT 0,
    ADD COLUMN recent_average_amount       NUMERIC(15, 2),
    ADD COLUMN recent_max_amount           NUMERIC(15, 2),
    ADD COLUMN recent_max_deviation_score  NUMERIC(6, 2),
    ADD COLUMN recent_top_transaction_id   BIGINT,
    ADD COLUMN maturity_days               INTEGER       NOT NULL DEFAULT 7,
    ADD COLUMN baseline_start              TIMESTAMP,
    ADD COLUMN baseline_end                TIMESTAMP;

-- ---------------------------------------------------------------------
-- Tables filles : le critere anti-rafale
--
-- distinct_days = nombre de jours calendaires DISTINCTS ou la valeur a ete
-- observee. C'est ce compteur qui empeche une attaque de se declarer
-- habituelle : cinq virements passes la meme nuit vers un pays inconnu font
-- cinq occurrences, mais UN seul jour distinct. Le seuil de maturation
-- (habit-min-distinct-days) n'est pas franchi, le pays reste nouveau.
--
-- Le defaut 1 est volontairement PRUDENT pour les lignes existantes : avec le
-- seuil par defaut de 2 jours, il ne suffit pas a valider une habitude. Les
-- habitudes reelles seront reconfirmees au premier recalcul plutot que
-- reconduites sur une supposition.
-- ---------------------------------------------------------------------
ALTER TABLE behavior_profile_country
    ADD COLUMN distinct_days INTEGER NOT NULL DEFAULT 1;

ALTER TABLE behavior_profile_beneficiary
    ADD COLUMN distinct_days INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN total_amount  NUMERIC(19, 2);

ALTER TABLE behavior_profile_hour
    ADD COLUMN distinct_days INTEGER NOT NULL DEFAULT 1;


-- =====================================================================
-- ETAPE 2 - Reprise des lignes existantes
-- =====================================================================

-- Sans cette reprise, baseline_start / baseline_end resteraient NULL jusqu'au
-- premier recalcul et l'analyse d'une transaction ne saurait pas ou s'arrete
-- la reference. On borne maturity_days a window_days - 1 pour ne jamais vider
-- la baseline d'un profil calcule sur une fenetre courte.
UPDATE client_behavior_profile
SET baseline_start = window_start,
    baseline_end   = COALESCE(window_end, last_updated) - INTERVAL '7 days',
    maturity_days  = LEAST(7, GREATEST(0, window_days - 1));

-- Une ligne fille sans occurrence garderait distinct_days = 1, ce qui
-- violerait la contrainte distinct_days <= occurrence_count posee a l'etape 3.
UPDATE behavior_profile_country      SET distinct_days = 0 WHERE occurrence_count = 0;
UPDATE behavior_profile_beneficiary  SET distinct_days = 0 WHERE occurrence_count = 0;
UPDATE behavior_profile_hour         SET distinct_days = 0 WHERE occurrence_count = 0;


-- =====================================================================
-- ETAPE 3 - Contraintes d'integrite
-- =====================================================================

-- Le score agrege est borne a 100 par construction (noisy-OR). La contrainte
-- documente l'invariant et fait echouer un calcul errone tout de suite, plutot
-- que de laisser une valeur absurde remonter jusqu'au tableau de bord.
ALTER TABLE client_behavior_profile
    ADD CONSTRAINT chk_cbp_recent_score
        CHECK (recent_max_deviation_score IS NULL
            OR (recent_max_deviation_score >= 0 AND recent_max_deviation_score <= 100));

-- Une zone recente aussi large que la fenetre laisserait une baseline vide :
-- le profil serait structurellement INSUFFICIENT_DATA sans que rien ne le dise.
ALTER TABLE client_behavior_profile
    ADD CONSTRAINT chk_cbp_maturity
        CHECK (maturity_days >= 0 AND maturity_days < window_days);

ALTER TABLE behavior_profile_country
    ADD CONSTRAINT chk_bpc_distinct_days
        CHECK (distinct_days >= 0 AND distinct_days <= occurrence_count);

ALTER TABLE behavior_profile_beneficiary
    ADD CONSTRAINT chk_bpb_distinct_days
        CHECK (distinct_days >= 0 AND distinct_days <= occurrence_count);

ALTER TABLE behavior_profile_hour
    ADD CONSTRAINT chk_bph_distinct_days
        CHECK (distinct_days >= 0 AND distinct_days <= occurrence_count);


-- =====================================================================
-- ETAPE 4 - Index
-- =====================================================================

-- Tri du tableau de bord : "les clients dont l'activite recente s'ecarte le
-- plus". Sans index, chaque ouverture de l'ecran trierait tout le parc.
CREATE INDEX idx_behavior_profile_recent_score
    ON client_behavior_profile (recent_max_deviation_score DESC NULLS LAST);

-- ---------------------------------------------------------------------
-- Le vrai gain de performance du module
--
-- La requete centrale est toujours la meme :
--
--   ... from bank_transaction t join account a on t.source_account_id = a.id
--   where a.client_id = ? and t.status = ? and t.transaction_date >= ? and < ?
--
-- bank_transaction ne portait que des index a UNE colonne. PostgreSQL
-- choisissait idx_transaction_source_account, remontait toutes les
-- transactions du compte, puis filtrait statut et dates en memoire. Sur un
-- compte a 20 000 lignes dont 40 dans la fenetre : 19 960 lignes lues pour
-- rien, a chaque recalcul.
--
-- Ordre des colonnes : les egalites d'abord (source_account_id, status),
-- l'intervalle ensuite (transaction_date). L'inverse casserait la recherche --
-- une colonne d'intervalle placee avant une egalite rend inexploitable tout ce
-- qui la suit dans l'index.
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_transaction_account_status_date
    ON bank_transaction (source_account_id, status, transaction_date);

-- Le recalcul de masse part de la date seule, tous clients confondus :
-- "quels clients ont bouge depuis ?". Statut d'abord, date ensuite.
CREATE INDEX IF NOT EXISTS idx_transaction_status_date
    ON bank_transaction (status, transaction_date);

-- La jointure account -> client est traversee a chaque requete du module.
-- Sans cet index, PostgreSQL parcourt sequentiellement account.
CREATE INDEX IF NOT EXISTS idx_account_client
    ON account (client_id);