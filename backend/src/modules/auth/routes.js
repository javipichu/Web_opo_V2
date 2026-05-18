import { Router } from 'express';
import { authLimiter } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/auth.js';
import { changePasswordSchema, loginSchema, registerSchema } from './validation.js';
import * as authService from './service.js';

export const authRouter = Router();

authRouter.post('/register', authLimiter, async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const result = await authService.register(data);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', authLimiter, async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.userSafe });
});

// JWT stateless: el "logout" lo materializa el cliente borrando su token.
// Mantenemos el endpoint por consistencia API y como hook para una futura blacklist.
authRouter.post('/logout', requireAuth, (_req, res) => {
  res.json({ ok: true });
});

// Cambio de contraseña: voluntario (con `current_password`) o forzado tras
// reset por admin (solo `new_password`). Rate-limited como /auth/login para
// dificultar ataques de fuerza bruta contra la contraseña actual.
authRouter.post('/change-password', authLimiter, requireAuth, async (req, res, next) => {
  try {
    const data = changePasswordSchema.parse(req.body);
    await authService.changePassword(req.user.id, data);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
