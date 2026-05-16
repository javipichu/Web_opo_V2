import { verifyToken } from '../lib/jwt.js';
import { findUserById, resetQuotaIfDue, sanitizeUser } from '../modules/users/queries.js';
import { HttpError } from './error.js';

const parseBearer = (header) => {
  if (!header || typeof header !== 'string') return null;
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
};

export function requireAuth(req, _res, next) {
  const token = parseBearer(req.headers.authorization);
  if (!token) return next(new HttpError(401, 'No autenticado'));
  try {
    const payload = verifyToken(token);
    const dbUser = findUserById(payload.sub);
    if (!dbUser) return next(new HttpError(401, 'Sesión inválida'));
    req.user = resetQuotaIfDue(dbUser);
    req.userSafe = sanitizeUser(req.user);
    next();
  } catch {
    next(new HttpError(401, 'Token inválido o expirado'));
  }
}

// Encadenar SIEMPRE después de requireAuth.
export function requireAdmin(req, _res, next) {
  if (!req.user) return next(new HttpError(401, 'No autenticado'));
  if (req.user.role !== 'admin') {
    return next(new HttpError(403, 'Requiere permisos de administrador'));
  }
  next();
}
