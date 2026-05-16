import { isUnlimitedAlerts, maxAlertsFor } from '../../config/plans.js';
import { HttpError } from '../../middleware/error.js';
import { countItems } from '../items/queries.js';
import {
  countActiveAlertsByUser,
  deleteAlertByIdForUser,
  findAlertByIdForUser,
  insertAlert,
  listAlertsByUser,
  markAlertSeen,
} from './queries.js';

function parseFilters(filtersJson) {
  if (!filtersJson) return {};
  try {
    return JSON.parse(filtersJson);
  } catch {
    return {};
  }
}

function shapeAlert(row, newCount = 0, totalCount = 0) {
  return {
    id: row.id,
    name: row.name,
    filters: parseFilters(row.filters_json),
    active: !!row.active,
    last_seen_at: row.last_seen_at,
    created_at: row.created_at,
    new_count: newCount,
    total_count: totalCount,
  };
}

export function list(userId) {
  const rows = listAlertsByUser(userId);
  return rows.map((row) => {
    const filters = parseFilters(row.filters_json);
    const totalCount = countItems(filters);
    const newCount = countItems(filters, row.last_seen_at);
    return shapeAlert(row, newCount, totalCount);
  });
}

export function create(user, payload) {
  if (!isUnlimitedAlerts(user.plan)) {
    const limit = maxAlertsFor(user.plan);
    const used = countActiveAlertsByUser(user.id);
    if (used >= limit) {
      throw new HttpError(409, 'Límite de alertas alcanzado para tu plan', {
        plan: user.plan,
        used,
        limit,
      });
    }
  }
  const row = insertAlert(user.id, payload.name, payload.filters);
  return shapeAlert(row, 0, countItems(payload.filters));
}

export function remove(userId, id) {
  const ok = deleteAlertByIdForUser(id, userId);
  if (!ok) throw new HttpError(404, 'Alerta no encontrada');
}

export function markSeen(userId, id) {
  const exists = findAlertByIdForUser(id, userId);
  if (!exists) throw new HttpError(404, 'Alerta no encontrada');
  markAlertSeen(id, userId);
  // Devolvemos la alerta actualizada con el contador a 0
  const updated = findAlertByIdForUser(id, userId);
  const filters = parseFilters(updated.filters_json);
  return shapeAlert(updated, 0, countItems(filters));
}
