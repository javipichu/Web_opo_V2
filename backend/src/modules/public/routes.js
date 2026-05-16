import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../../middleware/error.js';
import { findItemById } from '../items/queries.js';
import * as itemsService from '../items/service.js';

// Endpoints públicos: sin auth, sin cuota, pero bajo el apiLimiter general.
// Devuelven solo datos no sensibles (sin body, sin metadata interna profunda).

const highlightsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(12).default(6),
});

const idParamSchema = z.object({ id: z.coerce.number().int().positive() });

export const publicRouter = Router();

publicRouter.get('/highlights', (req, res, next) => {
  try {
    const { limit } = highlightsQuerySchema.parse(req.query);
    // Reutilizamos el listado privado con is_actionable=true.
    // El shape ya omite `body`: lo que devuelve es seguro publicar.
    const { items } = itemsService.list({
      is_actionable: true,
      limit,
      offset: 0,
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// Preview público de un item: SIN body, SIN metadata cruda profunda.
// Solo lo justo para que el usuario decida si quiere registrarse.
publicRouter.get('/items/:id', (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const row = findItemById(id);
    if (!row || !row.is_actionable) throw new HttpError(404, 'No encontrado');
    let metadata = null;
    try {
      const parsed = JSON.parse(row.metadata_json ?? '{}');
      metadata = {
        source: parsed.source ?? row.source_code ?? null,
        url_html: parsed.url_html ?? null,
        departamento: parsed.departamento ?? null,
      };
    } catch {
      /* metadata defectuosa: la omitimos */
    }
    res.json({
      item: {
        id: row.id,
        type: row.type,
        stage: row.stage,
        title: row.title,
        summary: row.summary,
        province: row.province,
        region: row.region,
        level: row.level,
        published_at: row.published_at,
        source: row.source_code,
        metadata,
      },
    });
  } catch (err) {
    next(err);
  }
});
