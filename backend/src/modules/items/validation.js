import { z } from 'zod';

const VALID_TYPES = ['oposicion', 'subvencion', 'licitacion', 'otro'];
const VALID_STAGES = [
  'convocatoria',
  'bolsa',
  'proceso_selectivo',
  'lista',
  'nombramiento',
  'adjudicacion_destino',
  'resolucion',
  'no_accionable',
  'otro',
];

// Acepta 'true' / 'false' / boolean nativo. z.coerce.boolean considera 'false' como true.
const booleanish = z
  .union([z.boolean(), z.literal('true'), z.literal('false')])
  .transform((v) => v === true || v === 'true');

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato esperado YYYY-MM-DD');

export const listQuerySchema = z
  .object({
    type: z.enum(VALID_TYPES).optional(),
    stage: z.enum(VALID_STAGES).optional(),
    is_actionable: booleanish.default(true),
    region: z.string().trim().min(2).max(50).optional(),
    province: z.string().trim().min(2).max(50).optional(),
    source: z.string().trim().min(2).max(20).optional(),
    search: z.string().trim().min(2).max(200).optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, {
    message: '`from` debe ser <= `to`',
    path: ['from'],
  });

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

// Parámetros que cuentan como "búsqueda" para descontar cuota.
// Nota: is_actionable se excluye a propósito (es un toggle, no una búsqueda).
const QUOTA_TRIGGER_KEYS = ['type', 'stage', 'region', 'province', 'source', 'search', 'from', 'to'];

export function isFilteredQuery(rawQuery) {
  return QUOTA_TRIGGER_KEYS.some(
    (k) => k in rawQuery && rawQuery[k] !== '' && rawQuery[k] != null,
  );
}
