import rateLimit from 'express-rate-limit';

// Rate limit estricto en endpoints de auth: mitiga brute-force.
// In-memory: válido para una sola instancia. Si escalas horizontalmente, migrar a store compartido.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos, prueba en unos minutos' },
});

// Rate limit general para la API. Más laxo.
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiadas peticiones' },
});
