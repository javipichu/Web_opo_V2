// Logger mínimo. Sin librerías externas hasta que las necesitemos de verdad.
// Filosofía: loggear solo lo importante (errores, auth, scrapers, transformaciones).

const ts = () => new Date().toISOString();

export const logger = {
  info: (msg, meta) => console.log(`[${ts()}] INFO  ${msg}`, meta ?? ''),
  warn: (msg, meta) => console.warn(`[${ts()}] WARN  ${msg}`, meta ?? ''),
  error: (msg, meta) => console.error(`[${ts()}] ERROR ${msg}`, meta ?? ''),
};
