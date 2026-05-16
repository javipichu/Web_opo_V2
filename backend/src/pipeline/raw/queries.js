import { db } from '../../db/index.js';

const stmts = {
  getSourceId: db.prepare('SELECT id FROM sources WHERE code = ?'),
  insertRaw: db.prepare(`
    INSERT INTO raw_items (source_id, external_id, raw_content, status)
    VALUES (@source_id, @external_id, @raw_content, @status)
    ON CONFLICT(source_id, external_id) DO NOTHING
  `),
  updateRawContent: db.prepare(`
    UPDATE raw_items
       SET raw_content = ?, status = ?, error = NULL
     WHERE id = ?
  `),
  markError: db.prepare(`
    UPDATE raw_items SET status = 'fetch_error', error = ? WHERE id = ?
  `),
  markProcessed: db.prepare(`
    UPDATE raw_items SET status = 'processed', processed_at = datetime('now') WHERE id = ?
  `),
  listByStatus: db.prepare(`
    SELECT id, source_id, external_id, raw_content, status, created_at
      FROM raw_items
     WHERE status = ?
     ORDER BY id ASC
     LIMIT ?
  `),
  findBySourceAndExt: db.prepare(`
    SELECT id, status FROM raw_items WHERE source_id = ? AND external_id = ?
  `),
};

export const getSourceIdByCode = (code) => stmts.getSourceId.get(code)?.id ?? null;

export function upsertSummaryEntry(sourceId, externalId, summaryObj) {
  const existing = stmts.findBySourceAndExt.get(sourceId, externalId);
  if (existing) return { id: existing.id, inserted: false, status: existing.status };
  const info = stmts.insertRaw.run({
    source_id: sourceId,
    external_id: externalId,
    raw_content: JSON.stringify(summaryObj),
    status: 'summary_only',
  });
  return { id: Number(info.lastInsertRowid), inserted: true, status: 'summary_only' };
}

export function attachDocumentContent(rawId, mergedContent, nextStatus = 'pending') {
  stmts.updateRawContent.run(JSON.stringify(mergedContent), nextStatus, rawId);
}

export const markFetchError = (rawId, errMsg) => stmts.markError.run(errMsg, rawId);
export const markRawProcessed = (rawId) => stmts.markProcessed.run(rawId);
export const listRawByStatus = (status, limit = 500) => stmts.listByStatus.all(status, limit);
