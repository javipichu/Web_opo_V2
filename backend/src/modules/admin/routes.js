import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/auth.js';
import * as adminService from './service.js';
import { idParamSchema, patchUserSchema } from './validation.js';

export const adminRouter = Router();

// Toda ruta del admin exige sesión + role=admin
adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/users', (_req, res, next) => {
  try {
    res.json({ users: adminService.listUsers() });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/users/:id', (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const payload = patchUserSchema.parse(req.body);
    const user = adminService.updateUser(req.user.id, id, payload);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/users/:id', (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    adminService.removeUser(req.user.id, id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/users/:id/reset-password', async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const result = await adminService.resetPassword(req.user.id, id);
    // result.temp_password viaja en plano una sola vez. NUNCA loggear.
    res.json(result);
  } catch (err) {
    next(err);
  }
});
