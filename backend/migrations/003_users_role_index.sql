-- Índice en users.role para que las consultas de admin filtren rápido.
-- La columna ya existe desde la migration 001 (default 'user').

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
