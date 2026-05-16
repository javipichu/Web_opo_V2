import { db } from '../../db/index.js';

const stmts = {
  insert: db.prepare(`
    INSERT INTO alerts (user_id, name, filters_json, active, last_seen_at)
    VALUES (?, ?, ?, 1, datetime('now'))
  `),
  listByUser: db.prepare(`
    SELECT id, user_id, name, filters_json, active, last_seen_at, created_at
      FROM alerts
     WHERE user_id = ?
     ORDER BY id DESC
  `),
  findByIdForUser: db.prepare(`
    SELECT id, user_id, name, filters_json, active, last_seen_at, created_at
      FROM alerts
     WHERE id = ? AND user_id = ?
  `),
  countForUser: db.prepare(`
    SELECT COUNT(*) AS c FROM alerts WHERE user_id = ? AND active = 1
  `),
  deleteByIdForUser: db.prepare(`
    DELETE FROM alerts WHERE id = ? AND user_id = ?
  `),
  markSeen: db.prepare(`
    UPDATE alerts SET last_seen_at = datetime('now') WHERE id = ? AND user_id = ?
  `),
};

export function insertAlert(userId, name, filters) {
  const info = stmts.insert.run(userId, name, JSON.stringify(filters));
  return stmts.findByIdForUser.get(Number(info.lastInsertRowid), userId);
}

export const listAlertsByUser = (userId) => stmts.listByUser.all(userId);
export const findAlertByIdForUser = (id, userId) => stmts.findByIdForUser.get(id, userId);
export const countActiveAlertsByUser = (userId) => stmts.countForUser.get(userId).c;
export const deleteAlertByIdForUser = (id, userId) =>
  stmts.deleteByIdForUser.run(id, userId).changes > 0;
export const markAlertSeen = (id, userId) =>
  stmts.markSeen.run(id, userId).changes > 0;
