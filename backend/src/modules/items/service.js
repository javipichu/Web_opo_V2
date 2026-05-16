import { HttpError } from '../../middleware/error.js';
import { findItemById, listItems } from './queries.js';

function parseJson(s) {
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

// Forma de un item en LISTADO (sin body, metadata reducida).
function shapeListItem(row) {
  const metadata = parseJson(row.metadata_json) ?? {};
  return {
    id: row.id,
    type: row.type,
    stage: row.stage,
    is_actionable: !!row.is_actionable,
    title: row.title,
    summary: row.summary,
    province: row.province,
    region: row.region,
    level: row.level,
    published_at: row.published_at,
    source: metadata.source ?? null,
    url_html: metadata.url_html ?? null,
    created_at: row.created_at,
  };
}

// Forma de un item en DETALLE (body completo, metadata íntegra).
function shapeDetailItem(row) {
  return {
    id: row.id,
    type: row.type,
    stage: row.stage,
    is_actionable: !!row.is_actionable,
    title: row.title,
    summary: row.summary,
    body: row.body,
    province: row.province,
    region: row.region,
    level: row.level,
    requirements: parseJson(row.requirements_json),
    published_at: row.published_at,
    content_hash: row.content_hash,
    source: row.source_code,
    metadata: parseJson(row.metadata_json),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function list(filters) {
  const { limit, offset, ...rest } = filters;
  const { rows, has_more } = listItems(rest, limit, offset);
  return {
    items: rows.map(shapeListItem),
    has_more,
    limit,
    offset,
  };
}

export function getById(id) {
  const row = findItemById(id);
  if (!row) throw new HttpError(404, 'Item no encontrado');
  return shapeDetailItem(row);
}
