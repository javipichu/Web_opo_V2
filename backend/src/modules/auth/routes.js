import { Router } from 'express';
import { authLimiter } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/auth.js';
import { loginSchema, registerSchema } from './validation.js';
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
