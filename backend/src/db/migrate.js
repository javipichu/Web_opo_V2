import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { db } from './index.js';

const MIGRATIONS_DIR = resolve(process.cwd(), 'migrations');

db.exec(`
  CREATE TABLE IF NOT EXISTS schema_migrations (
    filename   TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

const applied = new Set(
  db.prepare('SELECT filename FROM schema_migrations').all().map((r) => r.filename),
);

const files = readdirSync(MIGRATIONS_DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort();

const pending = files.filter((f) => !applied.has(f));

if (pending.length === 0) {
  console.log('Sin migraciones pendientes.');
  process.exit(0);
}

const recordMigration = db.prepare('INSERT INTO schema_migrations (filename) VALUES (?)');

for (const file of pending) {
  const sql = readFileSync(resolve(MIGRATIONS_DIR, file), 'utf8');
  const tx = db.transaction(() => {
    db.exec(sql);
    recordMigration.run(file);
  });
  try {
    tx();
    console.log(`Aplicada: ${file}`);
  } catch (err) {
    console.error(`Fallo en migración ${file}:`, err.message);
    process.exit(1);
  }
}

console.log(`${pending.length} migración(es) aplicadas.`);
