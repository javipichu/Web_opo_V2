import { db } from '../../db/index.js';

// Columnas para listado: omitimos body (puede pesar 20KB por fila).
const LIST_COLUMNS = `
  i.id, i.type, i.stage, i.is_actionable,
  i.title, i.summary, i.province, i.region, i.level,
  i.published_at, i.content_hash, i.metadata_json,
  i.created_at
`;

const FROM_JOINS = `
  FROM items i
  LEFT JOIN raw_items ri ON ri.id = i.raw_item_id
  LEFT JOIN sources s ON s.id = ri.source_id
`;

const stmts = {
  insert: db.prepare(`
    INSERT INTO items (
      raw_item_id, type, stage, is_actionable, title, body, summary,
      province, region, level, requirements_json, published_at,
      content_hash, metadata_json
    ) VALUES (
      @raw_item_id, @type, @stage, @is_actionable, @title, @body, @summary,
      @province, @region, @level, @requirements_json, @published_at,
      @content_hash, @metadata_json
    )
    ON CONFLICT(content_hash) DO NOTHING
  `),
  countByHash: db.prepare('SELECT id FROM items WHERE content_hash = ?'),
  findById: db.prepare(`
    SELECT i.id, i.raw_item_id, i.type, i.stage, i.is_actionable,
           i.title, i.body, i.summary, i.province, i.region, i.level,
           i.requirements_json, i.published_at, i.content_hash,
           i.metadata_json, i.created_at, i.updated_at,
           s.code AS source_code
      FROM items i
      LEFT JOIN raw_items ri ON ri.id = i.raw_item_id
      LEFT JOIN sources s ON s.id = ri.source_id
     WHERE i.id = ?
  `),
};

export const findItemById = (id) => stmts.findById.get(id);

// Construye cláusula WHERE para items y los `params` correspondientes.
// Compartido entre listItems (Fase 4) y countItems (Fase 6 — contador de alertas).
// `is_actionable` solo se filtra si viene en filters (a propósito para alerts).
// `opts.since`: añade `i.created_at > ?` (para contar "nuevos desde X").
export function buildItemsWhere(filters, opts = {}) {
  const where = [];
  const params = [];

  if (typeof filters.is_actionable === 'boolean') {
    where.push('i.is_actionable = ?');
    params.push(filters.is_actionable ? 1 : 0);
  }
  if (filters.type) {
    where.push('i.type = ?');
    params.push(filters.type);
  }
  if (filters.stage) {
    where.push('i.stage = ?');
    params.push(filters.stage);
  }
  if (filters.region) {
    where.push('i.region = ?');
    params.push(filters.region);
  }
  if (filters.province) {
    where.push('i.province = ?');
    params.push(filters.province);
  }
  if (filters.from) {
    where.push('i.published_at >= ?');
    params.push(filters.from);
  }
  if (filters.to) {
    where.push('i.published_at <= ?');
    params.push(filters.to);
  }
  if (filters.source) {
    where.push('s.code = ?');
    params.push(filters.source);
  }
  if (filters.search) {
    const terms = filters.search.split(/\s+/).filter((t) => t.length >= 2);
    for (const term of terms) {
      where.push('(i.title LIKE ? OR i.summary LIKE ? OR i.body LIKE ?)');
      const pattern = `%${term}%`;
      params.push(pattern, pattern, pattern);
    }
  }
  if (opts.since) {
    where.push('i.created_at > ?');
    params.push(opts.since);
  }

  return { where: where.length ? where.join(' AND ') : '1=1', params };
}

// Lista paginada con filtros opcionales. Devuelve `limit+1` filas para detectar has_more.
export function listItems(filters, limit, offset) {
  const { where, params } = buildItemsWhere(filters);
  const sql = `
    SELECT ${LIST_COLUMNS}
    ${FROM_JOINS}
     WHERE ${where}
     ORDER BY i.published_at DESC, i.id DESC
     LIMIT ? OFFSET ?
  `;
  const rows = db.prepare(sql).all(...params, limit + 1, offset);
  const has_more = rows.length > limit;
  return { rows: has_more ? rows.slice(0, limit) : rows, has_more };
}

// Cuenta items que matchean filtros. `since` opcional para "nuevos desde fecha".
export function countItems(filters, since) {
  const { where, params } = buildItemsWhere(filters, { since });
  const sql = `SELECT COUNT(*) AS c ${FROM_JOINS} WHERE ${where}`;
  return db.prepare(sql).get(...params).c;
}

export function insertItem(record) {
  const existing = stmts.countByHash.get(record.content_hash);
  if (existing) return { id: existing.id, inserted: false };
  const info = stmts.insert.run({
    raw_item_id: record.raw_item_id,
    type: record.type,
    stage: record.stage,
    is_actionable: record.is_actionable ? 1 : 0,
    title: record.title,
    body: record.body ?? null,
    summary: record.summary ?? null,
    province: record.province ?? null,
    region: record.region ?? null,
    level: record.level ?? null,
    requirements_json: record.requirements_json ?? null,
    published_at: record.published_at ?? null,
    content_hash: record.content_hash,
    metadata_json: record.metadata_json ?? null,
  });
  return { id: Number(info.lastInsertRowid), inserted: true };
}
