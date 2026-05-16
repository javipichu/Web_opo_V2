import { Router } from 'express';
import { db } from '../../db/index.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  const dbOk = (() => {
    try {
      db.prepare('SELECT 1').get();
      return true;
    } catch {
      return false;
    }
  })();

  res.json({
    status: dbOk ? 'ok' : 'degraded',
    db: dbOk,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});
