import { db } from '../../db/index.js';

const stmts = {
  listUsers: db.prepare(`
    SELECT
      u.id, u.email, u.role, u.plan,
      u.quota_used, u.quota_reset_at, u.created_at,
      (SELECT COUNT(*) FROM alerts a WHERE a.user_id = u.id) AS alerts_count
    FROM users u
    ORDER BY u.id DESC
  `),
  findById: db.prepare(`
    SELECT id, email, role, plan, quota_used, quota_reset_at, created_at FROM users WHERE id = ?
  `),
  countAdmins: db.prepare("SELECT COUNT(*) c FROM users WHERE role = 'admin'"),
  updateRole: db.prepare('UPDATE users SET role = ? WHERE id = ?'),
  updatePlan: db.prepare('UPDATE users SET plan = ? WHERE id = ?'),
  updateQuotaUsed: db.prepare('UPDATE users SET quota_used = ? WHERE id = ?'),
  deleteUser: db.prepare('DELETE FROM users WHERE id = ?'),
};

export const listAllUsers = () => stmts.listUsers.all();
export const findUserById = (id) => stmts.findById.get(id);
export const countAdmins = () => stmts.countAdmins.get().c;

export function patchUser(id, { role, plan, quota_used }) {
  // Aplica solo los campos provistos. Cada UPDATE es individual para que la firma
  // del prepared statement sea estable (sin SQL dinámico aquí).
  if (role !== undefined) stmts.updateRole.run(role, id);
  if (plan !== undefined) stmts.updatePlan.run(plan, id);
  if (quota_used !== undefined) stmts.updateQuotaUsed.run(quota_used, id);
  return stmts.findById.get(id);
}

export const deleteUserById = (id) => stmts.deleteUser.run(id).changes > 0;
