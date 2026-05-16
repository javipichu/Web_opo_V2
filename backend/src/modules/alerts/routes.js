import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import * as alertsService from './service.js';
import { createAlertSchema, idParamSchema } from './validation.js';

export const alertsRouter = Router();

alertsRouter.get('/', requireAuth, (req, res, next) => {
  try {
    res.json({ alerts: alertsService.list(req.user.id) });
  } catch (err) {
    next(err);
  }
});

alertsRouter.post('/', requireAuth, (req, res, next) => {
  try {
    const payload = createAlertSchema.parse(req.body);
    const alert = alertsService.create(req.user, payload);
    res.status(201).json({ alert });
  } catch (err) {
    next(err);
  }
});

alertsRouter.delete('/:id', requireAuth, (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    alertsService.remove(req.user.id, id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

alertsRouter.patch('/:id/seen', requireAuth, (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const alert = alertsService.markSeen(req.user.id, id);
    res.json({ alert });
  } catch (err) {
    next(err);
  }
});
