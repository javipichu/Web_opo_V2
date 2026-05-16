import { HttpError } from '../../middleware/error.js';
import { signToken } from '../../lib/jwt.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { createUser, findUserByEmail, sanitizeUser } from '../users/queries.js';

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
