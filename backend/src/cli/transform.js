// Uso: npm run transform
// Procesa todos los raw_items con status='pending' y los convierte en items.

import { logger } from '../lib/logger.js';
import { transformPending } from '../pipeline/runner.js';

try {
  const stats = transformPending();
  logger.info('[transform] resumen', stats);
  process.exit(0);
} catch (err) {
  logger.error(`[transform] FALLO: ${err.message}`);
  process.exit(1);
}
