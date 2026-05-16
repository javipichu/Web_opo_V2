// Backfill del BOE para un rango de fechas.
//
// Uso:
//   npm run backfill -- --days 365
//   npm run backfill -- --year 2025
//   npm run backfill -- --from 2025-01-01 --to 2025-12-31
//   npm run backfill -- --days 7 --dry-run
//   npm run backfill -- --days 365 --no-transform
//
// Garantías:
//   - Idempotente: días ya descargados no descargan otra vez (ON CONFLICT del schema).
//     Para un día ya completo solo se hace 1 petición al sumario y se omite el resto.
//   - Reanudable: si se corta a media ejecución, lanzar el mismo comando continúa
//     desde donde estaba.
//   - Aislamiento de errores: un día que falla no aborta el resto.

import { logger } from '../lib/logger.js';
import { transformPending } from '../pipeline/runner.js';
import { scrapeBoeForDate } from '../pipeline/sources/boe/index.js';

// ---------- args ----------

function parseArgs(argv) {
  const out = { dryRun: false, runTransform: true, source: 'BOE' };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--from') out.from = argv[++i];
    else if (a === '--to') out.to = argv[++i];
    else if (a === '--days') out.days = Number(argv[++i]);
    else if (a === '--year') out.year = Number(argv[++i]);
    else if (a === '--dry-run') out.dryRun = true;
    else if (a === '--no-transform') out.runTransform = false;
    else if (a === '--source') out.source = argv[++i];
    else if (a === '--help' || a === '-h') out.help = true;
    else {
      console.error(`Argumento desconocido: ${a}`);
      out.help = true;
    }
  }
  return out;
}

function printHelp() {
  console.log(`
Backfill del BOE para un rango de fechas.

Uso:
  npm run backfill -- --days N              # últimos N días
  npm run backfill -- --year YYYY           # año completo
  npm run backfill -- --from YYYY-MM-DD --to YYYY-MM-DD
  npm run backfill -- --days 365 --dry-run  # solo lista las fechas

Flags:
  --days N         Últimos N días (incluye hoy)
  --year YYYY      Año completo
  --from / --to    Rango explícito YYYY-MM-DD (--to opcional, default hoy)
  --dry-run        No descarga nada, solo lista las fechas que recorrería
  --no-transform   No corre transform tras cada día (solo descarga raw)
  --source CODE    Fuente (de momento solo 'BOE')
  --help / -h      Muestra esta ayuda
`);
}

// ---------- fechas ----------

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function daysAgo(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n + 1); // incluye hoy
  return d.toISOString().slice(0, 10);
}

function resolveRange(args) {
  if (args.year) {
    if (!/^\d{4}$/.test(String(args.year))) throw new Error(`--year inválido: ${args.year}`);
    return { from: `${args.year}-01-01`, to: `${args.year}-12-31` };
  }
  if (args.days) {
    if (!Number.isInteger(args.days) || args.days <= 0)
      throw new Error(`--days debe ser entero positivo: ${args.days}`);
    return { from: daysAgo(args.days), to: todayUTC() };
  }
  if (args.from || args.to) {
    const from = args.from;
    const to = args.to ?? todayUTC();
    if (!from) throw new Error('--from requerido si usas --to sin --days/--year');
    return { from, to };
  }
  // Default: últimos 365 días
  return { from: daysAgo(365), to: todayUTC() };
}

function* iterateDates(fromISO, toISO) {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(fromISO)) throw new Error(`Fecha inválida: ${fromISO}`);
  if (!dateRegex.test(toISO)) throw new Error(`Fecha inválida: ${toISO}`);
  const start = new Date(fromISO + 'T00:00:00Z');
  const end = new Date(toISO + 'T00:00:00Z');
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()))
    throw new Error(`Rango de fechas inválido: ${fromISO} -> ${toISO}`);
  if (start > end) throw new Error(`--from (${fromISO}) > --to (${toISO})`);
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    yield d.toISOString().slice(0, 10);
  }
}

// ---------- formato ----------

function pct(n, total) {
  if (!total) return '0%';
  return `${Math.round((n / total) * 100)}%`;
}

function fmtSec(ms) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rs = s % 60;
  if (m < 60) return `${m}m ${rs}s`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return `${h}h ${rm}m`;
}

// ---------- main ----------

async function run() {
  const args = parseArgs(process.argv);
  if (args.help) {
    printHelp();
    process.exit(0);
  }

  let range;
  try {
    range = resolveRange(args);
  } catch (err) {
    console.error(`Error en argumentos: ${err.message}`);
    printHelp();
    process.exit(1);
  }

  const dates = Array.from(iterateDates(range.from, range.to));

  logger.info(
    `[backfill] fuente=${args.source} rango=${range.from} a ${range.to} (${dates.length} días)` +
      (args.dryRun ? ' [DRY RUN]' : ''),
  );

  if (args.dryRun) {
    for (const d of dates) console.log(d);
    process.exit(0);
  }

  if (args.source !== 'BOE') {
    console.error(`Fuente no soportada: ${args.source}. Solo BOE por ahora.`);
    process.exit(1);
  }

  const startedAt = Date.now();

  // Stats acumulados
  const totals = {
    days_ok: 0,
    days_failed: 0,
    raw_new: 0,
    raw_enriched: 0,
    raw_skipped: 0,
    raw_failed: 0,
    items_created: 0,
    items_duplicated: 0,
    transform_errors: 0,
  };
  const failedDates = [];

  for (let i = 0; i < dates.length; i++) {
    const date = dates[i];
    const tag = `[${i + 1}/${dates.length} ${pct(i + 1, dates.length)}]`;
    try {
      const r = await scrapeBoeForDate(date);
      totals.raw_new += r.inserted;
      totals.raw_enriched += r.enriched;
      totals.raw_skipped += r.skipped;
      totals.raw_failed += r.failed;

      if (args.runTransform) {
        const t = transformPending({ batchSize: 1000 });
        totals.items_created += t.items_created;
        totals.items_duplicated += t.items_duplicated;
        totals.transform_errors += t.errors;
        logger.info(
          `[backfill]${tag} ${date} OK · raw_new=${r.inserted} enriched=${r.enriched} skipped=${r.skipped} failed=${r.failed} · items_new=${t.items_created} dup=${t.items_duplicated}`,
        );
      } else {
        logger.info(
          `[backfill]${tag} ${date} OK · raw_new=${r.inserted} enriched=${r.enriched} skipped=${r.skipped} failed=${r.failed}`,
        );
      }
      totals.days_ok += 1;
    } catch (err) {
      totals.days_failed += 1;
      failedDates.push(date);
      logger.warn(`[backfill]${tag} ${date} FAIL · ${err.message}`);
    }

    // Resumen parcial cada 30 días
    if ((i + 1) % 30 === 0) {
      logger.info(
        `[backfill] progreso ${i + 1}/${dates.length} (${pct(i + 1, dates.length)}) · elapsed=${fmtSec(Date.now() - startedAt)}`,
      );
    }
  }

  const elapsed = Date.now() - startedAt;
  logger.info('[backfill] === RESUMEN ===');
  logger.info(`[backfill] rango ${range.from} -> ${range.to} (${dates.length} días)`);
  logger.info(`[backfill] tiempo total ${fmtSec(elapsed)}`);
  logger.info(
    `[backfill] días: ok=${totals.days_ok}, fallidos=${totals.days_failed}`,
  );
  logger.info(
    `[backfill] raw_items: nuevos=${totals.raw_new}, enriquecidos=${totals.raw_enriched}, omitidos=${totals.raw_skipped}, fallos_fetch=${totals.raw_failed}`,
  );
  if (args.runTransform) {
    logger.info(
      `[backfill] items: nuevos=${totals.items_created}, duplicados=${totals.items_duplicated}, errores_transform=${totals.transform_errors}`,
    );
  }
  if (failedDates.length) {
    logger.warn(
      `[backfill] reintenta los días fallidos:\n  npm run backfill -- --from ${failedDates[0]} --to ${failedDates.at(-1)}`,
    );
    logger.warn(`[backfill] fechas fallidas: ${failedDates.join(', ')}`);
  }

  process.exit(totals.days_failed > 0 ? 2 : 0);
}

run().catch((err) => {
  logger.error(`[backfill] error inesperado: ${err.stack ?? err.message}`);
  process.exit(1);
});
