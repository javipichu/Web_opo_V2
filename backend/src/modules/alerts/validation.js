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

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato esperado YYYY-MM-DD');

// Esquema de filtros que una alerta puede tener guardados.
// Mismo conjunto que listQuerySchema pero sin limit/offset (alertas no paginan).
export const alertFiltersSchema = z
  .object({
    type: z.enum(VALID_TYPES).optional(),
    stage: z.enum(VALID_STAGES).optional(),
    is_actionable: z.boolean().optional(),
    region: z.string().trim().min(2).max(50).optional(),
    province: z.string().trim().min(2).max(50).optional(),
    source: z.string().trim().min(2).max(20).optional(),
    search: z.string().trim().min(2).max(200).optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, {
    message: '`from` debe ser <= `to`',
    path: ['from'],
  })
  // Una alerta sin ningún filtro coincidiría con todo el BOE → no útil
  .refine(
    (v) =>
      Boolean(
        v.type || v.stage || v.region || v.province || v.source ||
          v.search || v.from || v.to || typeof v.is_actionable === 'boolean',
      ),
    { message: 'La alerta debe tener al menos un filtro' },
  );

export const createAlertSchema = z.object({
  name: z.string().trim().min(2).max(60),
  filters: alertFiltersSchema,
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
