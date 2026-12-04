-- =============================================================================
--  Module ALERTS & NOTIFICATIONS : Tables et contraintes
-- -----------------------------------------------------------------------------
--  Aligné sur le diagramme de classes UML :
--    - Alert (id, reference, title, description, severity, status, risk_score, client_id, transaction_id, assigned_to)
--    - AlertAssignment (id, alert_id, assigned_to, assigned_by, assigned_at, unassigned_at, reason)
--    - Notification (id, title, message, type, is_read, user_id, alert_id, created_at)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1) Table ALERTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference VARCHAR(50) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(1000),
    severity VARCHAR(20) NOT NULL,
    status VARCHAR(30) NOT NULL,
    risk_score NUMERIC(5, 2) NOT NULL,
    client_id BIGINT REFERENCES client(id) ON DELETE SET NULL,
    transaction_id BIGINT REFERENCES bank_transaction(id) ON DELETE SET NULL,
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    updated_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts (status);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts (severity);
CREATE INDEX IF NOT EXISTS idx_alerts_risk_score ON alerts (risk_score DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_client ON alerts (client_id);
CREATE INDEX IF NOT EXISTS idx_alerts_transaction ON alerts (transaction_id);
CREATE INDEX IF NOT EXISTS idx_alerts_assigned_to ON alerts (assigned_to);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts (created_at DESC);

-- -----------------------------------------------------------------------------
-- 2) Table ALERT_ASSIGNMENTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS alert_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_id UUID NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
    assigned_to UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_at TIMESTAMP NOT NULL DEFAULT now(),
    unassigned_at TIMESTAMP,
    reason VARCHAR(500)
);

CREATE INDEX IF NOT EXISTS idx_alert_assignments_alert ON alert_assignments (alert_id);
CREATE INDEX IF NOT EXISTS idx_alert_assignments_assigned_to ON alert_assignments (assigned_to);
CREATE INDEX IF NOT EXISTS idx_alert_assignments_assigned_at ON alert_assignments (assigned_at DESC);

-- -----------------------------------------------------------------------------
-- 3) Table NOTIFICATIONS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    type VARCHAR(50) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alert_id UUID REFERENCES alerts(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications (user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_alert ON notifications (alert_id);
