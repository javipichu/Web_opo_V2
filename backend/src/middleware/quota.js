import { isUnlimited, quotaFor } from '../config/plans.js';
import { consumeQuota } from '../modules/users/queries.js';
import { isFilteredQuery } from '../modules/items/validation.js';
import { HttpError } from './error.js';

// Encadenar SIEMPRE después de requireAuth.
// Consume cuota ANTES de servir: si el endpoint falla después, la cuenta vale.
// Aceptable trade-off para MVP — prioriza prevenir abuso sobre exactitud.
export function enforceQuota(req, _res, next) {
  const { user } = req;
  if (!user) return next(new HttpError(401, 'No autenticado'));

  if (isUnlimited(user.plan)) return next();

  const limit = quotaFor(user.plan);
  if (user.quota_used >= limit) {
    return next(
      new HttpError(429, 'Cuota mensual agotada', {
        plan: user.plan,
        quota_used: user.quota_used,
        limit,
        quota_reset_at: user.quota_reset_at,
      }),
    );
  }

  consumeQuota(user.id);
  req.user.quota_used += 1;
  next();
}

// Variante: solo aplica si la query lleva filtros/búsqueda.
// Navegar la lista por defecto (sin parámetros, o solo paginación) NO consume cuota.
export function enforceQuotaIfFiltered(req, res, next) {
  if (!isFilteredQuery(req.query)) return next();
  return enforceQuota(req, res, next);
}
