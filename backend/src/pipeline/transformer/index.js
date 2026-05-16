import { createHash } from 'node:crypto';
import { classifyIsActionable, classifyStage, classifyType } from './classify.js';
import { detectLocation } from './location.js';
import { boeDateToIso } from './normalize.js';

const MAX_SUMMARY_CHARS = 280;
const MAX_BODY_CHARS = 20000;

function truncate(s, n) {
  if (!s) return s;
  if (s.length <= n) return s;
  return s.slice(0, n - 1).trimEnd() + '…';
}

function buildSummary(text) {
  if (!text) return null;
  const firstParagraph = text.split(/\n\n+/)[0] ?? text;
  return truncate(firstParagraph.replace(/\s+/g, ' ').trim(), MAX_SUMMARY_CHARS);
}

function hashContent({ identificador, titulo, texto }) {
  // El identificador del BOE es ya único globalmente, pero hasheamos titulo+texto
  // para detectar duplicados *de contenido* entre fuentes (p.ej. mismo decreto
  // publicado en BOE y DOG). Incluimos identificador como discriminador débil.
  const h = createHash('sha256');
  h.update(identificador || '');
  h.update('');
  h.update(titulo || '');
  h.update('');
  h.update(texto?.slice(0, 5000) || '');
  return h.digest('hex');
}

// rawContent: el JSON serializado en raw_items.raw_content tras attachDocumentContent.
// Estructura: { summary: <entrada del sumario>, document: <doc parseado> }
export function buildItem(rawItemId, rawContent) {
  const summary = rawContent.summary ?? {};
  const document = rawContent.document ?? {};

  const titulo = document.titulo ?? summary.titulo ?? '';
  const texto = document.texto ?? '';
  const identificador = document.identificador ?? summary.identificador;

  const type = classifyType({
    titulo,
    seccion_codigo: summary.seccion_codigo,
    epigrafe_nombre: summary.epigrafe_nombre,
  });
  const stage = classifyStage({ titulo, seccion_codigo: summary.seccion_codigo });
  const is_actionable = classifyIsActionable({
    type,
    stage,
    seccion_codigo: summary.seccion_codigo,
  });
  const { region, province } = detectLocation({
    titulo,
    departamento_nombre: summary.departamento_nombre ?? document.departamento,
  });

  const publishedYYYYMMDD =
    document.fecha_publicacion ?? summary.fecha_publicacion ?? null;

  return {
    raw_item_id: rawItemId,
    type,
    stage,
    is_actionable,
    title: titulo,
    body: truncate(texto, MAX_BODY_CHARS),
    summary: buildSummary(texto),
    province,
    region,
    level: null, // pendiente: extracción de nivel/grupo. Heurísticas en iteración futura.
    requirements_json: null,
    published_at: boeDateToIso(publishedYYYYMMDD),
    content_hash: hashContent({ identificador, titulo, texto }),
    metadata_json: JSON.stringify({
      source: 'BOE',
      identificador,
      seccion_codigo: summary.seccion_codigo,
      seccion_nombre: summary.seccion_nombre,
      departamento: summary.departamento_nombre,
      epigrafe: summary.epigrafe_nombre,
      url_html: summary.url_html,
      url_pdf: summary.url_pdf,
      url_xml: summary.url_xml,
      rango: document.rango,
    }),
  };
}
