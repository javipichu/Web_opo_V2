import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { requestLogger } from './middleware/requestLogger.js';
import { adminRouter } from './modules/admin/routes.js';
import { alertsRouter } from './modules/alerts/routes.js';
import { authRouter } from './modules/auth/routes.js';
import { healthRouter } from './modules/health/routes.js';
import { itemsRouter } from './modules/items/routes.js';
import { publicRouter } from './modules/public/routes.js';
import { startCronIfEnabled, stopCron } from './cron/index.js';

const app = express();

app.disable('x-powered-by');
// `trust proxy` se activa solo cuando estamos detrás de un proxy/tunnel real
// (Cloudflare Tunnel, Nginx). Sin proxy NO debe estar a true: cualquier cliente
// puede falsificar X-Forwarded-For y eludir el rate-limit.
if (env.TRUST_PROXY) app.set('trust proxy', 1);
app.use(helmet());
app.use(compression());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json({ limit: '100kb' }));
app.use(requestLogger);

app.use('/', healthRouter);
app.use('/auth', authRouter);
app.use('/api', apiLimiter);
app.use('/api/public', publicRouter);
app.use('/api/items', itemsRouter);
app.use('/api/alerts', alertsRouter);
app.use('/api/admin', adminRouter);

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(env.PORT, () => {
  logger.info(`API escuchando en :${env.PORT} (${env.NODE_ENV})`);
  startCronIfEnabled();
});

const shutdown = (signal) => {
  logger.info(`Recibido ${signal}, cerrando...`);
  stopCron();
  server.close(() => process.exit(0));
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
