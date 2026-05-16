// Cron interno opcional. Solo se enciende si CRON_ENABLED=true.
//
// Política:
//  - Cron de scrape diario: descarga el sumario del día (UTC) y transforma.
//  - Si una ejecución falla, se loggea y se intenta la siguiente vez.
//  - No hay lock distribuido: pensado para una sola instancia. Si pasamos
//    a multi-instancia, mover el scheduler fuera del proceso web.

import cron from 'node-cron';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { scrapeBoeForDate } from '../pipeline/sources/boe/index.js';
import { transformPending } from '../pipeline/runner.js';

let scheduledTask = null;
let inFlight = false;

function todayIso() {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function runScrapeAndTransform(date) {
  if (inFlight) {
    logger.warn('[cron] ya hay un job en curso, salto este tick');
    return;
  }
  inFlight = true;
  try {
    logger.info(`[cron] arrancando scrape BOE ${date}`);
    const scrapeResult = await scrapeBoeForDate(date);
    logger.info('[cron] scrape OK', scrapeResult);
    const transformResult = transformPending();
    logger.info('[cron] transform OK', transformResult);
  } catch (err) {
    logger.error(`[cron] fallo: ${err.message}`);
  } finally {
    inFlight = false;
  }
}

export function startCronIfEnabled() {
  if (!env.CRON_ENABLED) {
    logger.info('[cron] desactivado (CRON_ENABLED=false)');
    return;
  }
  if (!cron.validate(env.CRON_SCHEDULE)) {
    logger.error(`[cron] CRON_SCHEDULE inválido: ${env.CRON_SCHEDULE}`);
    return;
  }
  scheduledTask = cron.schedule(env.CRON_SCHEDULE, () => {
    runScrapeAndTransform(todayIso()).catch((err) =>
      logger.error(`[cron] runner error: ${err.message}`),
    );
  });
  logger.info(`[cron] activo con schedule "${env.CRON_SCHEDULE}"`);
}

export function stopCron() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}

// Exportado para que tests/CLI puedan disparar manualmente sin esperar al cron.
export { runScrapeAndTransform };
