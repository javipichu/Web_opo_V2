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

// Patrones de párrafos triviales que aparecen como primer <p> en documentos BOE:
//  - Numerales romanos / arábigos solos: "I", "II.", "1", "1."
//  - Títulos de sección comunes: "Antecedentes", "Antecedentes de hecho", "Hechos",
//    "Fundamentos de derecho", "Considerando", "Vistos", "Resuelvo", "Bases",
//    "Preámbulo", "Exposición de motivos", "Dispongo", "Acuerdo"
//  - Ordinales sueltos: "Primero.", "Segunda.", etc.
//  - Solo fecha: "Agosto 2025", "12 de mayo de 2024"
//  - Demasiado corto (<30 chars sin contenido sustantivo)
export function isMeaninglessParagraph(p) {
  if (!p) return true;
  const t = p.trim();
  if (t.length < 30) return true;

  const normalized = t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\.$/, '')
    .trim();

  if (/^[ivxlcdm]+$/.test(normalized)) return true;
  if (/^\d+$/.test(normalized)) return true;

  const ORDINALS =
    /^(primer[oa]|segund[oa]|tercer[oa]|cuart[oa]|quint[oa]|sext[oa]|septim[oa]|octav[oa]|noven[oa]|decim[oa])$/;
  if (ORDINALS.test(normalized)) return true;

  const SECTION_HEADERS = new Set([
    'antecedentes',
    'antecedentes de hecho',
    'hechos',
    'fundamentos de derecho',
    'fundamentos juridicos',
    'considerando',
    'vistos',
    'resuelvo',
    'resuelve',
    'acuerdo',
    'bases',
    'expone',
    'exposicion de motivos',
    'preambulo',
    'disponen',
    'dispongo',
  ]);
  if (SECTION_HEADERS.has(normalized)) return true;

  const MONTHS = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre';
  if (new RegExp(`^(${MONTHS})( de)? \\d{4}$`, 'i').test(t.replace(/\.$/, ''))) return true;
  if (new RegExp(`^\\d{1,2} de (${MONTHS}) de \\d{4}$`, 'i').test(t.replace(/\.$/, ''))) return true;

  return false;
}

function buildSummary(text) {
  if (!text) return null;
  const paragraphs = text
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Busca el primer párrafo sustantivo entre los 8 primeros
  for (const p of paragraphs.slice(0, 8)) {
    if (!isMeaninglessParagraph(p)) {
      return truncate(p.replace(/\s+/g, ' ').trim(), MAX_SUMMARY_CHARS);
    }
  }

  // Fallback: si todos los primeros son ruido, el más largo entre los 5 primeros
  if (paragraphs.length === 0) return null;
  const longest = paragraphs.slice(0, 5).reduce(
    (best, p) => (p.length > best.length ? p : best),
    paragraphs[0],
  );
  return truncate(longest.replace(/\s+/g, ' ').trim(), MAX_SUMMARY_CHARS);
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
