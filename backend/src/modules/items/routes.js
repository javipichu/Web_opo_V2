import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { enforceQuotaIfFiltered } from '../../middleware/quota.js';
import * as itemsService from './service.js';
import { idParamSchema, listQuerySchema } from './validation.js';

export const itemsRouter = Router();

itemsRouter.get('/', requireAuth, enforceQuotaIfFiltered, (req, res, next) => {
  try {
    const filters = listQuerySchema.parse(req.query);
    const result = itemsService.list(filters);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

itemsRouter.get('/:id', requireAuth, (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const item = itemsService.getById(id);
    res.json({ item });
  } catch (err) {
    next(err);
  }
});
