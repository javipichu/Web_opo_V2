import { config } from 'dotenv';
import { z } from 'zod';

config();

const DEFAULT_JWT_SECRET = 'change-me-min-32-chars-long-secret-xxxxxxxx';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_PATH: z.string().min(1).default('./data/radar.db'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
  JWT_SECRET: z.string().min(32).default(DEFAULT_JWT_SECRET),
  // Cron interno opcional (Fase 7). Default OFF. Cuando ON, ejecuta scrape diario.
  CRON_ENABLED: z
    .union([z.literal('true'), z.literal('false')])
    .default('false')
    .transform((v) => v === 'true'),
  // Expresión cron estándar. Default: 08:00 diario.
  CRON_SCHEDULE: z.string().default('0 8 * * *'),
  // Activar cuando el backend está detrás de un proxy/tunnel (Cloudflare Tunnel,
  // Nginx, etc.). Hace que express-rate-limit y los logs vean la IP real del
  // cliente. NUNCA poner a true en local — permitiría spoofing de X-Forwarded-For.
  TRUST_PROXY: z
    .union([z.literal('true'), z.literal('false')])
    .default('false')
    .transform((v) => v === 'true'),
  // Capa IA (futura). Hoy solo existe el contrato y un proveedor mock.
  // AI_ENABLED queda OFF hasta que implementemos el enrichment real tras desplegar.
  AI_ENABLED: z
    .union([z.literal('true'), z.literal('false')])
    .default('false')
    .transform((v) => v === 'true'),
  // Proveedor a usar cuando AI_ENABLED=true. Por ahora solo 'mock'.
  // En el futuro: 'ollama' | 'openai' | 'anthropic'.
  AI_PROVIDER: z.string().default('mock'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Configuración de entorno inválida:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

// Hardening: en producción, el JWT_SECRET no puede quedarse en el default.
// Si pasa, fallamos en arranque (mejor crashear que servir JWTs adivinables).
if (env.NODE_ENV === 'production' && env.JWT_SECRET === DEFAULT_JWT_SECRET) {
  console.error(
    'FATAL: JWT_SECRET tiene el valor default en producción. ' +
      'Define un secreto fuerte en la variable de entorno JWT_SECRET (mínimo 32 chars).',
  );
  process.exit(1);
}
