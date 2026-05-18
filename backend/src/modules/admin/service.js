import { generateTemporaryPassword, hashPassword } from '../../lib/password.js';
import { HttpError } from '../../middleware/error.js';
import { updateUserPassword } from '../users/queries.js';
import {
  countAdmins,
  deleteUserById,
  findUserById,
  listAllUsers,
  patchUser,
} from './queries.js';

function shapeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    plan: row.plan,
    quota_used: row.quota_used,
    quota_reset_at: row.quota_reset_at,
    created_at: row.created_at,
    alerts_count: row.alerts_count ?? 0,
  };
}

export function listUsers() {
  return listAllUsers().map(shapeUser);
}

export function updateUser(actingUserId, targetId, payload) {
  const target = findUserById(targetId);
  if (!target) throw new HttpError(404, 'Usuario no encontrado');

  // Self-protection: un admin no puede auto-degradarse del rol admin (queda sistema sin admin)
  if (payload.role === 'user' && target.id === actingUserId && target.role === 'admin') {
    if (countAdmins() <= 1) {
      throw new HttpError(409, 'No puedes degradar al único admin del sistema');
    }
  }
  // Self-protection: un admin no puede degradarse su propio rol mediante /admin (evita despiste)
  if (payload.role === 'user' && target.id === actingUserId) {
    throw new HttpError(409, 'Usa el CLI grant-admin --revoke para degradar tu propia cuenta');
  }

  return shapeUser(patchUser(targetId, payload));
}

// Genera contraseña temporal, la hashea y la guarda. Marca al usuario para que
// deba cambiarla en el siguiente uso. Devuelve la temp en plano UNA VEZ al admin.
export async function resetPassword(actingUserId, targetId) {
  if (targetId === actingUserId) {
    throw new HttpError(409, 'Para tu propia cuenta usa cambiar contraseña');
  }
  const target = findUserById(targetId);
  if (!target) throw new HttpError(404, 'Usuario no encontrado');

  const tempPassword = generateTemporaryPassword();
  const hash = await hashPassword(tempPassword);
  updateUserPassword(target.id, hash, 1);
  return { email: target.email, temp_password: tempPassword };
}

export function removeUser(actingUserId, targetId) {
  if (targetId === actingUserId) {
    throw new HttpError(409, 'No puedes eliminar tu propia cuenta desde el panel');
  }
  const target = findUserById(targetId);
  if (!target) throw new HttpError(404, 'Usuario no encontrado');
  if (target.role === 'admin' && countAdmins() <= 1) {
    throw new HttpError(409, 'No puedes eliminar al único admin del sistema');
  }
  deleteUserById(targetId);
}
