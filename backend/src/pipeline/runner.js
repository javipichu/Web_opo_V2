import { logger } from '../lib/logger.js';
import { insertItem } from '../modules/items/queries.js';
import {
  listRawByStatus,
  markFetchError,
  markRawProcessed,
} from './raw/queries.js';
import { buildItem } from './transformer/index.js';

export function transformPending({ batchSize = 500 } = {}) {
  const pending = listRawByStatus('pending', batchSize);
  if (pending.length === 0) {
    logger.info('[transform] sin raw_items pendientes');
    return { processed: 0, items_created: 0, items_duplicated: 0, errors: 0 };
  }

  logger.info(`[transform] procesando ${pending.length} raw_items`);
  let processed = 0;
  let items_created = 0;
  let items_duplicated = 0;
  let errors = 0;

  for (const raw of pending) {
    let parsed;
    try {
      parsed = JSON.parse(raw.raw_content);
    } catch (err) {
      markFetchError(raw.id, `raw_content no es JSON válido: ${err.message}`);
      errors += 1;
      continue;
    }

    try {
      const record = buildItem(raw.id, parsed);
      const { inserted } = insertItem(record);
      if (inserted) items_created += 1;
      else items_duplicated += 1;
      markRawProcessed(raw.id);
      processed += 1;
    } catch (err) {
      logger.warn(`[transform] error en raw_item ${raw.id}: ${err.message}`);
      markFetchError(raw.id, `transform: ${err.message}`.slice(0, 500));
      errors += 1;
    }
  }

  logger.info(
    `[transform] fin: procesados=${processed}, nuevos=${items_created}, duplicados=${items_duplicated}, errores=${errors}`,
  );
  return { processed, items_created, items_duplicated, errors };
}
