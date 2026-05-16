import { normalizeForMatch } from './normalize.js';

// ====== TYPE ======
// Heurísticas en orden de prioridad. La sección del BOE es señal MUY fuerte:
//  - 2B (Oposiciones y concursos)  → oposicion (casi siempre)
//  - 5A (Anuncios - Licitaciones)  → licitacion (casi siempre)
//  - 3  (Otras disposiciones)       → puede ser subvencion según keywords
//  - 2A (Nombramientos)             → no_accionable (asignamos type por keyword si lo hay)

const OPOSICION_KW = [
  'oposicion',
  'oposiciones',
  'proceso selectivo',
  'procesos selectivos',
  'plazas de',
  'bolsa de empleo',
  'bolsa de trabajo',
  'convocatoria de plazas',
  'convocan plazas',
  'concurso oposicion',
  'concurso-oposicion',
  'personal funcionario',
  'personal laboral fijo',
];

const SUBVENCION_KW = [
  'subvencion',
  'subvenciones',
  'ayudas',
  'ayuda',
  'beca',
  'becas',
  'convocatoria de ayudas',
  'convocatoria de subvenciones',
  'concesion de subvenciones',
  'bases reguladoras',
  'linea de ayudas',
];

const LICITACION_KW = [
  'licitacion',
  'pliego',
  'pliegos',
  'contrato de servicios',
  'contrato de suministro',
  'contrato de obras',
  'adjudicacion del contrato',
  'expediente de contratacion',
  'formalizacion del contrato',
];

const hasAny = (text, kws) => kws.some((kw) => text.includes(kw));

export function classifyType({ titulo, seccion_codigo, epigrafe_nombre }) {
  const t = normalizeForMatch(`${titulo ?? ''} ${epigrafe_nombre ?? ''}`);

  // Atajo por sección
  if (seccion_codigo === '2B') return 'oposicion';
  if (seccion_codigo === '5A') return 'licitacion';

  if (hasAny(t, LICITACION_KW)) return 'licitacion';
  if (hasAny(t, SUBVENCION_KW)) return 'subvencion';
  if (hasAny(t, OPOSICION_KW)) return 'oposicion';

  return 'otro';
}

// ====== STAGE ======
// Definidos en brief: convocatoria, bolsa, proceso_selectivo, lista,
// nombramiento, adjudicacion_destino, resolucion, no_accionable, otro.

export function classifyStage({ titulo, seccion_codigo }) {
  const t = normalizeForMatch(titulo);

  if (seccion_codigo === '2A') return 'nombramiento';

  if (/\b(se convoca|convocatoria|se convocan)\b/.test(t)) return 'convocatoria';
  if (/\bbolsa de (empleo|trabajo|interinos)\b/.test(t)) return 'bolsa';
  if (/\bproceso selectivo\b/.test(t)) return 'proceso_selectivo';
  if (/\b(lista provisional|lista definitiva|relacion de admitidos|relacion provisional|relacion definitiva)\b/.test(t))
    return 'lista';
  if (/\b(nombramiento|se nombra|toma de posesion)\b/.test(t)) return 'nombramiento';
  if (/\badjudicacion de (destinos|puestos)\b/.test(t)) return 'adjudicacion_destino';
  if (/\bresolucion\b/.test(t)) return 'resolucion';

  return 'otro';
}

// ====== IS_ACTIONABLE ======
// Accionable = el usuario puede actuar: presentarse, solicitar, optar.
// No accionable: ya pasó la oportunidad (nombramientos, adjudicaciones, resoluciones de procesos).

const NO_ACTIONABLE_STAGES = new Set([
  'nombramiento',
  'adjudicacion_destino',
  'resolucion',
  'lista', // listas de admitidos/excluidos: solo informativo, ya estás dentro/fuera
]);

const ACTIONABLE_TYPES = new Set(['oposicion', 'subvencion', 'licitacion']);

export function classifyIsActionable({ type, stage, seccion_codigo }) {
  if (seccion_codigo === '2A') return false;
  if (NO_ACTIONABLE_STAGES.has(stage)) return false;
  // Sección 1 (Disposiciones generales) sin señales claras de oportunidad
  // = Reales Decretos, leyes, normativa. Informativo, no accionable.
  if (seccion_codigo === '1' && !ACTIONABLE_TYPES.has(type)) return false;
  return true;
}
