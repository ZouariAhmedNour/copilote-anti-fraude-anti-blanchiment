-- =============================================================================
--  Module RISK : declenchement d'alerte
-- -----------------------------------------------------------------------------
--  Le score seul ne dit pas s'il faut agir. On persiste la DECISION a cote du
--  score pour trois raisons :
--    1. auditabilite (rapport section 12) : on doit pouvoir prouver plus tard
--       qu'une transaction a bien declenche une alerte au moment de son
--       evaluation, meme si l'admin a depuis deplace les seuils ;
--    2. la file de supervision se lit alors avec un index, sans recalculer ;
--    3. le futur module `alert` (rapport section 13) lira cette colonne au lieu
--       de redupliquer la logique de decision.
--
--  Le CRITERE reste configurable en base, conformement a la section 8 : c'est
--  une colonne sur risk_level_threshold, pas une constante Java.
--
--  Types alignes sur les entites JPA pour passer ddl-auto=validate (Hibernate 7).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1) Quels niveaux declenchent une alerte
-- ---------------------------------------------------------------------------
ALTER TABLE risk_level_threshold
    ADD COLUMN alert_trigger BOOLEAN NOT NULL DEFAULT FALSE;

-- Defaut metier : HIGH et CRITICAL alertent, NORMAL et MEDIUM sont classes sans
-- action. L'admin peut descendre a MEDIUM via PUT /api/v1/risk/thresholds/{id}.
UPDATE risk_level_threshold
SET alert_trigger = TRUE, updated_at = now()
WHERE level IN ('HIGH', 'CRITICAL');

COMMENT ON COLUMN risk_level_threshold.alert_trigger IS
    'Vrai si un score classe a ce niveau declenche une alerte. Les niveaux declencheurs doivent former le haut de l echelle (invariant applicatif).';

-- ---------------------------------------------------------------------------
-- 2) La decision figee sur chaque evaluation
-- ---------------------------------------------------------------------------
ALTER TABLE risk_assessment
    ADD COLUMN alert_triggered BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE risk_assessment
    ADD COLUMN alert_reason VARCHAR(500);

-- Reprise de l'historique : on rejoue la regle par defaut sur les evaluations
-- deja en base, pour ne pas laisser une colonne a FALSE qui mentirait.
UPDATE risk_assessment
SET alert_triggered = TRUE,
    alert_reason    = 'Reconstitue par migration : niveau ' || risk_level
        || ' au-dessus du seuil d alerte par defaut (HIGH, CRITICAL).'
WHERE risk_level IN ('HIGH', 'CRITICAL');

UPDATE risk_assessment
SET alert_reason = 'Reconstitue par migration : niveau ' || risk_level
    || ' sous le seuil d alerte par defaut.'
WHERE risk_level NOT IN ('HIGH', 'CRITICAL');

-- Index partiel : la file de supervision ne lit que les lignes en alerte, donc
-- l'index ne porte que sur elles. Il reste minuscule meme avec des millions
-- d'evaluations classees NORMAL.
CREATE INDEX idx_risk_assessment_alert
    ON risk_assessment (total_score DESC, evaluated_at DESC)
    WHERE alert_triggered;

COMMENT ON COLUMN risk_assessment.alert_triggered IS
    'Decision figee au moment de l evaluation : deplacer un seuil ensuite ne reecrit pas l historique';
COMMENT ON COLUMN risk_assessment.alert_reason IS
    'Justification lisible de la decision, y compris quand aucune alerte n est levee';