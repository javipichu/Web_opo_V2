import { HttpError } from '../../middleware/error.js';
import { signToken } from '../../lib/jwt.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import {
  createUser,
  findUserByEmail,
  findUserByIdWithHash,
  sanitizeUser,
  updateUserPassword,
} from '../users/queries.js';

const GENERIC_AUTH_ERROR = 'Credenciales inválidas';

export async function register({ email, password }) {
  if (findUserByEmail(email)) {
    throw new HttpError(409, 'Email ya registrado');
  }
  const passwordHash = await hashPassword(password);
  const user = createUser({ email, passwordHash });
  return { token: signToken({ sub: user.id }), user: sanitizeUser(user) };
}

export async function login({ email, password }) {
  const user = findUserByEmail(email);
  if (!user) {
    // mismo coste: ejecutamos compare contra un hash dummy para no filtrar timing
    await verifyPassword(password, '$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinvalid');
    throw new HttpError(401, GENERIC_AUTH_ERROR);
  }
  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) throw new HttpError(401, GENERIC_AUTH_ERROR);
  return { token: signToken({ sub: user.id }), user: sanitizeUser(user) };
}

// Cambia la contraseña del usuario autenticado.
//   - Si must_change_password=true (vino de reset por admin), basta `new_password`
//   - Si es cambio voluntario, requiere `current_password` (verifica contra hash)
// En ambos casos:
//   - Tras cambio, must_change_password queda en 0
//   - La nueva no puede ser la misma que la anterior
export async function changePassword(userId, { current_password, new_password }) {
  const user = findUserByIdWithHash(userId);
  if (!user) throw new HttpError(401, 'Sesión inválida');

  const isForced = !!user.must_change_password;
  if (!isForced) {
    if (!current_password) {
      throw new HttpError(400, 'Debes indicar tu contraseña actual');
    }
    const ok = await verifyPassword(current_password, user.password_hash);
    if (!ok) throw new HttpError(401, 'Contraseña actual incorrecta');
  }

  const sameAsBefore = await verifyPassword(new_password, user.password_hash);
  if (sameAsBefore) {
    throw new HttpError(400, 'La nueva contraseña debe ser distinta de la actual');
  }

  const newHash = await hashPassword(new_password);
  updateUserPassword(userId, newHash, 0);
}
