-- =====================================================================
-- TrustGuard - Seed de test du module comportemental, client 4
--
-- A executer directement en base (psql / pgAdmin / DataGrip). Ce fichier
-- n'est PAS une migration Flyway : il vit dans db/seed et n'est jamais
-- applique automatiquement.
--
-- ---------------------------------------------------------------------
-- LE CALENDRIER EST LE POINT ESSENTIEL
-- ---------------------------------------------------------------------
--   |<--------------- window-days = 90 --------------->|
--   |<----------- BASELINE (83 j) ----------->|<- 7 j ->|
--   J-90                                    J-7       now
--                                            ^         ^
--                                   les stats et       la zone recente,
--                                   les habitudes      jugee contre la
--                                   viennent d'ici     baseline
--
-- Consequences pratiques :
--   * une transaction datee de MOINS de 7 jours n'entre jamais dans la
--     baseline. Si TOUT l'historique est recent, sampleSize = 0 et le
--     profil ressort INSUFFICIENT_DATA -- ce n'est pas un bug ;
--   * seules les transactions COMPLETED sont lues. Une transaction
--     PENDING ou FLAGGED n'existe pas pour le module comportemental.
--
-- Ce seed place donc 12 virements normaux entre J-58 et J-14 (baseline)
-- puis 5 virements d'attaque a J-2 (zone recente).
--
-- Idempotent : relancable a volonte, il purge d'abord ses propres lignes
-- (references prefixees SEED-BHV-).
-- =====================================================================


-- =====================================================================
-- ETAPE 0 - Garde-fou
-- Mieux vaut un message clair qu'un INSERT qui echoue sur une violation
-- de cle etrangere trente lignes plus bas.
-- =====================================================================
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM client WHERE id = 4) THEN
        RAISE EXCEPTION 'Le client 4 est introuvable : adaptez les identifiants de ce script.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM account WHERE client_id = 4) THEN
        RAISE EXCEPTION 'Le client 4 n''a aucun compte : creez un compte avant de seeder des transactions.';
    END IF;
END $$;


-- =====================================================================
-- ETAPE 1 - Beneficiaires
--
-- Trois beneficiaires tunisiens qui deviendront des habitudes, et un
-- beneficiaire russe qui doit rester NOUVEAU. C'est lui le sujet du test.
-- =====================================================================
INSERT INTO beneficiary (owner_id, linked_client_id, rib, full_name, country,
                         bank_name, type, status, usage_count, usual, creation_date)
VALUES
    (4, NULL, '10001000012345678901', 'STEG',            'Tunisie',
     'Banque Nationale',  'EXTERNAL', 'ACTIVE', 0, FALSE, (localtimestamp - INTERVAL '70 days')::date),
    (4, NULL, '10001000012345678902', 'Ooredoo Tunisie', 'Tunisie',
     'Banque Nationale',  'EXTERNAL', 'ACTIVE', 0, FALSE, (localtimestamp - INTERVAL '70 days')::date),
    (4, NULL, '10001000012345678903', 'Ahmed Ben Salah', 'Tunisie',
     'Amen Bank',         'EXTERNAL', 'ACTIVE', 0, FALSE, (localtimestamp - INTERVAL '70 days')::date),
    -- Cree il y a deux jours : c'est le beneficiaire de l'attaque.
    (4, NULL, '99999000012345678904', 'IVAN PETROV',     'Russie',
     'Sberbank',          'EXTERNAL', 'ACTIVE', 0, FALSE, (localtimestamp - INTERVAL '2 days')::date)
ON CONFLICT (owner_id, rib) DO NOTHING;


-- =====================================================================
-- ETAPE 2 - Purge du seed precedent
-- =====================================================================
DELETE FROM bank_transaction WHERE reference LIKE 'SEED-BHV-%';


-- =====================================================================
-- ETAPE 3 - BASELINE : 12 virements normaux, de J-58 a J-14
--
-- Profil vise :
--   montants  ~ 50 a 110 DT   -> mediane 97.50, MAD 7.50, CV 0.26
--   heures    ~ 13h / 14h / 15h
--   pays      ~ Tunisie uniquement
--   part nocturne = 0
--
-- Chaque beneficiaire est paye sur des jours calendaires DISTINCTS : c'est
-- la condition de maturation (habit-min-distinct-days). STEG 6 fois sur
-- 6 jours, Ooredoo 3 fois sur 3 jours, Ahmed 3 fois sur 3 jours.
-- =====================================================================
INSERT INTO bank_transaction (reference, source_account_id, beneficiary_id, amount, currency,
                              swift_code, motif, type, status,
                              new_beneficiary, new_country, transaction_date, creation_date)
SELECT ref, account_id, beneficiary_id, amount, 'TND',
       NULL, motif, 'STANDARD', 'COMPLETED',
       FALSE, FALSE, ts, ts
FROM (
    SELECT v.ref,
           acc.id AS account_id,
           b.id   AS beneficiary_id,
           v.amount,
           v.motif,
           date_trunc('day', localtimestamp)
               - (v.days_ago || ' days')::interval
               + (v.hh       || ' hours')::interval
               + (v.mi       || ' minutes')::interval AS ts
    FROM (VALUES
        ('SEED-BHV-N01', 58, 14, 12, 100.00::numeric(15,2), '10001000012345678901', 'Facture electricite'),
        ('SEED-BHV-N02', 54, 13, 41,  95.00,                '10001000012345678902', 'Recharge telephone'),
        ('SEED-BHV-N03', 50, 15,  7, 105.00,                '10001000012345678901', 'Facture electricite'),
        ('SEED-BHV-N04', 46, 14, 33,  50.00,                '10001000012345678903', 'Remboursement'),
        ('SEED-BHV-N05', 42, 13, 55,  55.00,                '10001000012345678902', 'Recharge telephone'),
        ('SEED-BHV-N06', 38, 14, 18, 100.00,                '10001000012345678901', 'Facture electricite'),
        ('SEED-BHV-N07', 34, 15, 26, 110.00,                '10001000012345678903', 'Remboursement'),
        ('SEED-BHV-N08', 30, 14,  9,  90.00,                '10001000012345678901', 'Facture electricite'),
        ('SEED-BHV-N09', 26, 13, 48,  50.00,                '10001000012345678902', 'Recharge telephone'),
        ('SEED-BHV-N10', 22, 14, 22, 100.00,                '10001000012345678901', 'Facture electricite'),
        ('SEED-BHV-N11', 18, 15, 37,  95.00,                '10001000012345678903', 'Remboursement'),
        ('SEED-BHV-N12', 14, 13, 15, 105.00,                '10001000012345678901', 'Facture electricite')
    ) AS v(ref, days_ago, hh, mi, amount, rib, motif)
    CROSS JOIN (SELECT id FROM account WHERE client_id = 4 ORDER BY id LIMIT 1) AS acc
    JOIN beneficiary b ON b.owner_id = 4 AND b.rib = v.rib
) x;


-- =====================================================================
-- ETAPE 4 - ATTAQUE : 5 virements a J-2, vers la Russie, a 2 h du matin
--
-- Tout est cumule volontairement :
--   montant       3000 DT contre une mediane de 97.50  -> z robuste ~ 260
--   pays          Russie, absent de la baseline        -> NEW_COUNTRY  HIGH
--   beneficiaire  IVAN PETROV, jamais paye             -> NEW_BENEFICIARY HIGH
--   heure         02h, part nocturne de reference = 0  -> UNUSUAL_HOUR HIGH
--   rythme        5 operations en 8 minutes            -> BURST + FREQUENCY
--
-- Les cinq horodatages sont espaces de 2 minutes : la 5e voit 4
-- operations dans les 10 minutes precedentes, soit 5 au total, ce qui
-- atteint exactement burst-min-count.
--
-- Point cle : ces cinq lignes sont dans la zone recente. Elles ne
-- rentrent donc PAS dans la baseline, et la Russie ne peut pas se
-- declarer elle-meme habituelle. C'etait le bug.
-- =====================================================================
INSERT INTO bank_transaction (reference, source_account_id, beneficiary_id, amount, currency,
                              swift_code, motif, type, status,
                              new_beneficiary, new_country, transaction_date, creation_date)
SELECT ref, account_id, beneficiary_id, amount, 'TND',
       'SABRRUMMXXX', motif, 'INTERNATIONAL', 'COMPLETED',
       TRUE, TRUE, ts, ts
FROM (
    SELECT v.ref,
           acc.id AS account_id,
           b.id   AS beneficiary_id,
           v.amount,
           v.motif,
           date_trunc('day', localtimestamp)
               - (v.days_ago || ' days')::interval
               + (v.hh       || ' hours')::interval
               + (v.mi       || ' minutes')::interval AS ts
    FROM (VALUES
        ('SEED-BHV-A01', 2, 2,  3, 3000.00::numeric(15,2), '99999000012345678904', 'Transfert international'),
        ('SEED-BHV-A02', 2, 2,  5, 2800.00,                '99999000012345678904', 'Transfert international'),
        ('SEED-BHV-A03', 2, 2,  7, 3200.00,                '99999000012345678904', 'Transfert international'),
        ('SEED-BHV-A04', 2, 2,  9, 2900.00,                '99999000012345678904', 'Transfert international'),
        ('SEED-BHV-A05', 2, 2, 11, 3100.00,                '99999000012345678904', 'Transfert international')
    ) AS v(ref, days_ago, hh, mi, amount, rib, motif)
    CROSS JOIN (SELECT id FROM account WHERE client_id = 4 ORDER BY id LIMIT 1) AS acc
    JOIN beneficiary b ON b.owner_id = 4 AND b.rib = v.rib
) x;


-- =====================================================================
-- ETAPE 5 - Controle du calendrier AVANT de lancer le recalcul
--
-- Attendu : 12 lignes en zone BASELINE, 5 en zone RECENTE.
-- Si la colonne zone affiche 'RECENTE' partout, les dates sont trop
-- proches de maintenant : la baseline sera vide et le profil restera
-- INSUFFICIENT_DATA.
-- =====================================================================
SELECT t.reference,
       t.transaction_date,
       EXTRACT(HOUR FROM t.transaction_date)::int AS heure,
       t.amount,
       b.full_name,
       b.country,
       CASE WHEN t.transaction_date < localtimestamp - INTERVAL '7 days'
            THEN 'BASELINE' ELSE 'RECENTE' END AS zone
FROM bank_transaction t
JOIN beneficiary b ON b.id = t.beneficiary_id
WHERE t.reference LIKE 'SEED-BHV-%'
ORDER BY t.transaction_date;


-- =====================================================================
-- ETAPE 6 - Recalculer le profil, puis controler
--
-- Le recalcul passe par l'API (le module y applique sa logique complete) :
--
--   POST /api/v1/behavior/profiles/4/rebuild
--   Authorization: Bearer <token ANALYST ou ADMIN>
--   (pas de corps : la configuration behavior.* s'applique)
--
-- Attendu sur le profil :
--   behavior_status              = HIGH_RISK
--   sample_size                  = 12
--   median_amount                = 97.50
--   mad_amount                   = 7.50
--   coefficient_variation        ~ 0.2560
--   night_share                  = 0.0000
--   recent_transaction_count     = 5
--   recent_max_deviation_score   ~ 99.80
--   recent_top_transaction_id    = id de SEED-BHV-A05
--
-- Puis, sur les habitudes : la Russie et IVAN PETROV doivent etre
-- TOTALEMENT ABSENTS des trois tables filles -- pas "usual = false",
-- absents. Ils n'appartiennent pas a la baseline.
-- =====================================================================
SELECT behavior_status, sample_size, median_amount, mad_amount, standard_deviation,
       coefficient_variation, night_share, observed_days,
       recent_transaction_count, recent_max_deviation_score, recent_top_transaction_id,
       window_days, maturity_days, baseline_start, baseline_end
FROM client_behavior_profile
WHERE client_id = 4;

SELECT c.country, c.occurrence_count, c.distinct_days, c.share, c.usual
FROM behavior_profile_country c
JOIN client_behavior_profile p ON p.id = c.profile_id
WHERE p.client_id = 4
ORDER BY c.occurrence_count DESC;

SELECT b.beneficiary_name, b.occurrence_count, b.distinct_days, b.share, b.total_amount, b.usual
FROM behavior_profile_beneficiary b
JOIN client_behavior_profile p ON p.id = b.profile_id
WHERE p.client_id = 4
ORDER BY b.occurrence_count DESC;

SELECT h.hour_of_day, h.occurrence_count, h.distinct_days, h.share, h.usual
FROM behavior_profile_hour h
JOIN client_behavior_profile p ON p.id = h.profile_id
WHERE p.client_id = 4
ORDER BY h.hour_of_day;

-- Identifiant a passer a l'endpoint d'analyse :
--   GET /api/v1/behavior/analysis/transactions/{id}
SELECT id, reference, transaction_date, amount
FROM bank_transaction
WHERE reference IN ('SEED-BHV-A05', 'SEED-BHV-N12')
ORDER BY reference;
