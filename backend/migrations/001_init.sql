-- Radar Público — schema inicial
-- Pipeline: scraper -> raw_items -> transformer -> items

CREATE TABLE sources (
  id          INTEGER PRIMARY KEY,
  code        TEXT    NOT NULL UNIQUE,
  name        TEXT    NOT NULL,
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE raw_items (
  id           INTEGER PRIMARY KEY,
  source_id    INTEGER NOT NULL REFERENCES sources(id),
  external_id  TEXT    NOT NULL,
  raw_content  TEXT    NOT NULL,
  status       TEXT    NOT NULL DEFAULT 'pending',
  error        TEXT,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  processed_at TEXT,
  UNIQUE (source_id, external_id)
);

CREATE INDEX idx_raw_items_status ON raw_items(status);

CREATE TABLE items (
  id                INTEGER PRIMARY KEY,
  raw_item_id       INTEGER REFERENCES raw_items(id),
  type              TEXT    NOT NULL,
  stage             TEXT,
  is_actionable     INTEGER NOT NULL DEFAULT 1,
  title             TEXT    NOT NULL,
  body              TEXT,
  summary           TEXT,
  province          TEXT,
  region            TEXT,
  level             TEXT,
  requirements_json TEXT,
  published_at      TEXT,
  content_hash      TEXT    NOT NULL UNIQUE,
  metadata_json     TEXT,
  created_at        TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_items_type_published ON items(type, published_at DESC);
CREATE INDEX idx_items_province        ON items(province);
CREATE INDEX idx_items_region          ON items(region);
CREATE INDEX idx_items_stage           ON items(stage);
CREATE INDEX idx_items_actionable      ON items(is_actionable);

CREATE TABLE users (
  id             INTEGER PRIMARY KEY,
  email          TEXT    NOT NULL UNIQUE,
  password_hash  TEXT    NOT NULL,
  role           TEXT    NOT NULL DEFAULT 'user',
  plan           TEXT    NOT NULL DEFAULT 'free',
  quota_used     INTEGER NOT NULL DEFAULT 0,
  quota_reset_at TEXT    NOT NULL,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE alerts (
  id           INTEGER PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query        TEXT,
  filters_json TEXT,
  active       INTEGER NOT NULL DEFAULT 1,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_alerts_user ON alerts(user_id);

-- Seed mínimo de fuentes. Más se añadirán en Fase 3.
INSERT INTO sources (code, name) VALUES
  ('BOE', 'Boletín Oficial del Estado'),
  ('DOG', 'Diario Oficial de Galicia');
