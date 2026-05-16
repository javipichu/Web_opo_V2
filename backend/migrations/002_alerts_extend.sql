-- Alertas: extender con `name` (etiqueta visible al usuario) y
-- `last_seen_at` (para calcular "nuevos desde la última visita").
-- La columna existente `query` queda inutilizada (todo va en filters_json).

ALTER TABLE alerts ADD COLUMN name TEXT;
ALTER TABLE alerts ADD COLUMN last_seen_at TEXT;

CREATE INDEX idx_alerts_user_active ON alerts(user_id, active);
