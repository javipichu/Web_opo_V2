// Bootstrap del primer admin (y herramienta de mantenimiento).
//
//   npm run grant-admin -- usuario@ejemplo.com         → role=admin
//   npm run grant-admin -- usuario@ejemplo.com --revoke → role=user
//   npm run grant-admin -- --list                       → lista admins existentes
//
// Idempotente: si ya es admin, no hace nada y avisa.

import { db } from '../db/index.js';
import { logger } from '../lib/logger.js';

function parseArgs(argv) {
  const out = { revoke: false, list: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--revoke') out.revoke = true;
    else if (a === '--list') out.list = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else if (!a.startsWith('--')) out.email = a;
    else {
      console.error(`Argumento desconocido: ${a}`);
      out.help = true;
    }
  }
  return out;
}

function printHelp() {
  console.log(`
Promueve un usuario a admin (o lo degrada).

Uso:
  npm run grant-admin -- usuario@ejemplo.com           promover a admin
  npm run grant-admin -- usuario@ejemplo.com --revoke  degradar a user
  npm run grant-admin -- --list                        listar admins actuales
`);
}

const args = parseArgs(process.argv);
if (args.help) {
  printHelp();
  process.exit(0);
}

if (args.list) {
  const admins = db
    .prepare("SELECT id, email, plan, created_at FROM users WHERE role = 'admin' ORDER BY id")
    .all();
  if (admins.length === 0) {
    console.log('No hay administradores. Crea el primero con:');
    console.log('  npm run grant-admin -- tu@email.com');
  } else {
    console.log(`Administradores actuales (${admins.length}):`);
    admins.forEach((a) => console.log(`  ${a.id}\t${a.email}\t${a.plan}\t${a.created_at}`));
  }
  process.exit(0);
}

if (!args.email) {
  console.error('Falta el email.');
  printHelp();
  process.exit(1);
}

const email = args.email.trim().toLowerCase();
const user = db.prepare('SELECT id, email, role FROM users WHERE email = ?').get(email);

if (!user) {
  console.error(`Usuario no encontrado: ${email}`);
  console.error('Pídele que se registre antes de promoverlo.');
  process.exit(1);
}

if (args.revoke) {
  if (user.role !== 'admin') {
    console.log(`Usuario ${user.email} no era admin (role=${user.role}). Nada que hacer.`);
    process.exit(0);
  }
  const adminsRestantes = db
    .prepare("SELECT COUNT(*) c FROM users WHERE role = 'admin'")
    .get().c;
  if (adminsRestantes <= 1) {
    console.error('No puedes degradar al único admin del sistema.');
    process.exit(1);
  }
  db.prepare("UPDATE users SET role = 'user' WHERE id = ?").run(user.id);
  logger.info(`[grant-admin] degradado a user: ${user.email}`);
  process.exit(0);
}

if (user.role === 'admin') {
  console.log(`Usuario ${user.email} ya era admin. Nada que hacer.`);
  process.exit(0);
}

db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(user.id);
logger.info(`[grant-admin] promovido a admin: ${user.email}`);
process.exit(0);
