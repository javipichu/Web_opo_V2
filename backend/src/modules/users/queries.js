import { db } from '../../db/index.js';
import { QUOTA_WINDOW_DAYS } from '../../config/plans.js';

const isoNow = () => new Date().toISOString();
const isoIn = (days) => new Date(Date.now() + days * 86400_000).toISOString();

const stmts = {
  insert: db.prepare(`
    INSERT INTO users (email, password_hash, role, plan, quota_used, quota_reset_at)
    VALUES (@email, @password_hash, @role, @plan, 0, @quota_reset_at)
  `),
  findByEmail: db.prepare(`
    SELECT id, email, password_hash, role, plan, quota_used, quota_reset_at,
           must_change_password, created_at
    FROM users WHERE email = ?
  `),
  findById: db.prepare(`
    SELECT id, email, role, plan, quota_used, quota_reset_at,
           must_change_password, created_at
    FROM users WHERE id = ?
  `),
  // Variante con hash para flujos sensibles (change-password con current).
  findByIdWithHash: db.prepare(`
    SELECT id, email, password_hash, role, plan, quota_used, quota_reset_at,
           must_change_password, created_at
    FROM users WHERE id = ?
  `),
  updatePassword: db.prepare(`
    UPDATE users
       SET password_hash = ?, must_change_password = ?
     WHERE id = ?
  `),
  resetQuota: db.prepare(`
    UPDATE users SET quota_used = 0, quota_reset_at = ? WHERE id = ?
  `),
  incrementQuota: db.prepare(`
    UPDATE users SET quota_used = quota_used + 1 WHERE id = ?
  `),
};

export function createUser({ email, passwordHash, role = 'user', plan = 'free' }) {
  const info = stmts.insert.run({
    email,
    password_hash: passwordHash,
    role,
    plan,
    quota_reset_at: isoIn(QUOTA_WINDOW_DAYS),
  });
  return findUserById(info.lastInsertRowid);
}

export const findUserByEmail = (email) => stmts.findByEmail.get(email);
export const findUserById = (id) => stmts.findById.get(id);
export const findUserByIdWithHash = (id) => stmts.findByIdWithHash.get(id);

export function updateUserPassword(id, newHash, mustChange = 0) {
  stmts.updatePassword.run(newHash, mustChange ? 1 : 0, id);
}

// Reset perezoso: si la ventana caducó, resetea contador y devuelve la nueva fecha.
// Devuelve el usuario actualizado (o el mismo si no tocaba reset).
export function resetQuotaIfDue(user) {
  if (!user.quota_reset_at || new Date(user.quota_reset_at) > new Date()) {
    return user;
  }
  const newResetAt = isoIn(QUOTA_WINDOW_DAYS);
  stmts.resetQuota.run(newResetAt, user.id);
  return { ...user, quota_used: 0, quota_reset_at: newResetAt };
}

export const consumeQuota = (userId) => stmts.incrementQuota.run(userId);

export function sanitizeUser(user) {
  if (!user) return null;
  // eslint-disable-next-line no-unused-vars
  const { password_hash, ...safe } = user;
  return {
    id: safe.id,
    email: safe.email,
    role: safe.role,
    plan: safe.plan,
    quotaUsed: safe.quota_used,
    quotaResetAt: safe.quota_reset_at,
    mustChangePassword: !!safe.must_change_password,
    createdAt: safe.created_at,
  };
}

export { isoNow };
