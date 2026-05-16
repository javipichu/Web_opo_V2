// Uso:
//   npm run scrape -- BOE 2026-05-14
// Si no se pasa fecha, usa la de hoy (UTC, formato local Madrid también ok).

import { logger } from '../lib/logger.js';
import { scrapeBoeForDate } from '../pipeline/sources/boe/index.js';

const SOURCE_ADAPTERS = {
  BOE: scrapeBoeForDate,
};

function todayYYYYMMDD() {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const [, , sourceCode, date] = process.argv;

if (!sourceCode) {
  console.error('Uso: npm run scrape -- <SOURCE> [YYYY-MM-DD]');
  console.error('Fuentes disponibles:', Object.keys(SOURCE_ADAPTERS).join(', '));
  process.exit(1);
}

const adapter = SOURCE_ADAPTERS[sourceCode.toUpperCase()];
if (!adapter) {
  console.error(`Fuente desconocida: ${sourceCode}`);
  process.exit(1);
}

const targetDate = date ?? todayYYYYMMDD();

try {
  const result = await adapter(targetDate);
  logger.info(`[scrape] OK ${sourceCode} ${targetDate}`, result);
  process.exit(0);
} catch (err) {
  logger.error(`[scrape] FALLO ${sourceCode} ${targetDate}: ${err.message}`);
  process.exit(1);
}
