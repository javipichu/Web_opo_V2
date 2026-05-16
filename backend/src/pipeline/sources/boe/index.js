import { logger } from '../../../lib/logger.js';
import {
  attachDocumentContent,
  getSourceIdByCode,
  markFetchError,
  upsertSummaryEntry,
} from '../../raw/queries.js';
import { fetchDocumentXml, fetchSumarioJson } from './fetcher.js';
import { flattenSumario, parseDocumentXml } from './parser.js';

// Acepta '2024-05-15' o '20240515'. Devuelve '20240515'.
function normalizeDate(input) {
  const digits = String(input).replace(/-/g, '');
  if (!/^\d{8}$/.test(digits)) throw new Error(`Fecha inválida: ${input}`);
  return digits;
}

// Tope para el campo `texto` de cada documento que persistimos en raw_items.
// El BOE puede traer disposiciones de varios MB; conservar el cuerpo completo
// hincha la BBDD sin beneficio: el transformer solo lee los primeros KB.
const MAX_DOCUMENT_TEXT_CHARS = 60_000;

function capDocumentForStorage(doc) {
  if (!doc?.texto) return doc;
  if (doc.texto.length <= MAX_DOCUMENT_TEXT_CHARS) return doc;
  return {
    ...doc,
    texto: doc.texto.slice(0, MAX_DOCUMENT_TEXT_CHARS),
    texto_truncated: true,
    texto_original_length: doc.texto.length,
  };
}

export async function scrapeBoeForDate(rawDate) {
  const date = normalizeDate(rawDate);
  const sourceId = getSourceIdByCode('BOE');
  if (!sourceId) throw new Error('Fuente BOE no encontrada en tabla sources');

  logger.info(`[BOE] Descargando sumario ${date}...`);
  const sumario = await fetchSumarioJson(date);
  const entries = flattenSumario(sumario);
  logger.info(`[BOE] ${entries.length} entradas en el sumario`);

  let inserted = 0;
  let skipped = 0;
  let enriched = 0;
  let failed = 0;

  for (const [i, entry] of entries.entries()) {
    if (!entry.identificador) {
      skipped += 1;
      continue;
    }
    const { id: rawId, inserted: ins, status } = upsertSummaryEntry(
      sourceId,
      entry.identificador,
      entry,
    );
    if (ins) inserted += 1;
    else if (status !== 'summary_only') {
      // Ya fue enriquecido o procesado antes
      skipped += 1;
      continue;
    }

    if (!entry.url_xml) {
      markFetchError(rawId, 'sin url_xml en el sumario');
      failed += 1;
      continue;
    }

    try {
      const xml = await fetchDocumentXml(entry.identificador);
      const doc = capDocumentForStorage(parseDocumentXml(xml));
      attachDocumentContent(rawId, { summary: entry, document: doc }, 'pending');
      enriched += 1;
      if ((i + 1) % 25 === 0) {
        logger.info(`[BOE] Progreso ${i + 1}/${entries.length}`);
      }
    } catch (err) {
      logger.warn(`[BOE] Fallo descargando ${entry.identificador}: ${err.message}`);
      markFetchError(rawId, err.message.slice(0, 500));
      failed += 1;
    }
  }

  logger.info(
    `[BOE] Fin scrape ${date}: nuevos=${inserted}, omitidos=${skipped}, enriquecidos=${enriched}, fallos=${failed}`,
  );
  return { date, inserted, skipped, enriched, failed, total: entries.length };
}
