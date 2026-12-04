-- =====================================================================
-- TrustGuard - Seed comportemental du client 5
-- Expediteur : client 5 (Patrick Leblanc), compte 32001339959095265061
-- Beneficiaire : compte 11112222333333334444
--
-- A executer manuellement dans PostgreSQL (psql / pgAdmin / IntelliJ).
-- Cree 12 transactions historiques de reference et 5 transactions recentes.
-- Les references SEED-BHV5-% sont supprimees avant insertion : relancable.
-- Les 17 transactions sont INTERNATIONAL, SWIFT FRANCEFR, motif vide.
-- Devise conservee du seed modele : TND.
-- =====================================================================

BEGIN;

-- ETAPE 0 - Garde-fous
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM client WHERE id = 5) THEN
        RAISE EXCEPTION 'Le client 5 est introuvable.';
END IF;
    IF NOT EXISTS (
        SELECT 1 FROM account
        WHERE client_id = 5 AND account_number = '32001339959095265061'
    ) THEN
        RAISE EXCEPTION 'Le compte expediteur 32001339959095265061 est introuvable pour le client 5.';
END IF;
END $$;

-- ETAPE 1 - Beneficiaire du compte 11112222333333334444
-- Le schema fourni utilise beneficiary.rib (maximum 20 caracteres).
INSERT INTO beneficiary (owner_id, linked_client_id, rib, full_name, country,
                         bank_name, type, status, usage_count, usual, creation_date)
VALUES (5, NULL, '11112222333333334444', 'Beneficiaire international', 'France',
        'Banque internationale', 'EXTERNAL', 'ACTIVE', 0, FALSE,
        (localtimestamp - INTERVAL '70 days')::date)
    ON CONFLICT (owner_id, rib) DO NOTHING;

-- ETAPE 2 - Purge des transactions de ce seed precedent
DELETE FROM bank_transaction WHERE reference LIKE 'SEED-BHV5-%';

-- ETAPE 3 - BASELINE : 12 virements historiques, de J-58 a J-14
INSERT INTO bank_transaction (reference, source_account_id, beneficiary_id, amount, currency,
                              swift_code, motif, type, status,
                              new_beneficiary, new_country, transaction_date, creation_date)
SELECT v.ref, acc.id, b.id, v.amount, 'TND',
       'FRANCEFR', '', 'INTERNATIONAL', 'COMPLETED',
       FALSE, FALSE, v.ts, v.ts
FROM (
         SELECT x.ref, x.amount,
                date_trunc('day', localtimestamp)
                    - (x.days_ago || ' days')::interval
             + (x.hh || ' hours')::interval
             + (x.mi || ' minutes')::interval AS ts
         FROM (VALUES
                   ('SEED-BHV5-N01', 58, 14, 12, 100.00::numeric(15,2)),
                   ('SEED-BHV5-N02', 54, 13, 41,  95.00),
                   ('SEED-BHV5-N03', 50, 15,  7, 105.00),
                   ('SEED-BHV5-N04', 46, 14, 33,  50.00),
                   ('SEED-BHV5-N05', 42, 13, 55,  55.00),
                   ('SEED-BHV5-N06', 38, 14, 18, 100.00),
                   ('SEED-BHV5-N07', 34, 15, 26, 110.00),
                   ('SEED-BHV5-N08', 30, 14,  9,  90.00),
                   ('SEED-BHV5-N09', 26, 13, 48,  50.00),
                   ('SEED-BHV5-N10', 22, 14, 22, 100.00),
                   ('SEED-BHV5-N11', 18, 15, 37,  95.00),
                   ('SEED-BHV5-N12', 14, 13, 15, 105.00)
              ) AS x(ref, days_ago, hh, mi, amount)
     ) v
         CROSS JOIN (
    SELECT id FROM account
    WHERE client_id = 5 AND account_number = '32001339959095265061'
    ORDER BY id LIMIT 1
) acc
         JOIN beneficiary b ON b.owner_id = 5 AND b.rib = '11112222333333334444';

-- ETAPE 4 - ATTAQUE : 5 transactions recentes a J-2, groupees sur 8 minutes
-- Le beneficiaire est deja present dans la baseline; les indicateurs
-- new_beneficiary/new_country restent donc FALSE.
INSERT INTO bank_transaction (reference, source_account_id, beneficiary_id, amount, currency,
                              swift_code, motif, type, status,
                              new_beneficiary, new_country, transaction_date, creation_date)
SELECT v.ref, acc.id, b.id, v.amount, 'TND',
       'FRANCEFR', '', 'INTERNATIONAL', 'COMPLETED',
       FALSE, FALSE, v.ts, v.ts
FROM (
         SELECT x.ref, x.amount,
                date_trunc('day', localtimestamp) - INTERVAL '2 days'
             + (x.hh || ' hours')::interval
             + (x.mi || ' minutes')::interval AS ts
         FROM (VALUES
             ('SEED-BHV5-A01', 2,  3, 3000.00::numeric(15,2)),
             ('SEED-BHV5-A02', 2,  5, 2800.00),
             ('SEED-BHV5-A03', 2,  7, 3200.00),
             ('SEED-BHV5-A04', 2,  9, 2900.00),
             ('SEED-BHV5-A05', 2, 11, 3100.00)
             ) AS x(ref, hh, mi, amount)
     ) v
         CROSS JOIN (
    SELECT id FROM account
    WHERE client_id = 5 AND account_number = '32001339959095265061'
    ORDER BY id LIMIT 1
) acc
         JOIN beneficiary b ON b.owner_id = 5 AND b.rib = '11112222333333334444';

-- ETAPE 5 - Verification : doit retourner 17 lignes
SELECT t.id, t.reference, t.source_account_id, t.beneficiary_id,
       t.transaction_date, t.amount, t.currency, t.swift_code, t.motif,
       t.type, t.status, b.rib AS compte_beneficiaire,
       CASE WHEN t.transaction_date < localtimestamp - INTERVAL '7 days'
    THEN 'BASELINE' ELSE 'RECENTE' END AS zone
FROM bank_transaction t
JOIN beneficiary b ON b.id = t.beneficiary_id
WHERE t.reference LIKE 'SEED-BHV5-%'
ORDER BY t.transaction_date;

COMMIT;

-- Pour recalculer le profil apres insertion (API Spring Boot) :
-- POST /api/v1/behavior/profiles/5/rebuild
