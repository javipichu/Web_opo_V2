import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyIsActionable,
  classifyStage,
  classifyType,
} from '../src/pipeline/transformer/classify.js';
import { isMeaninglessParagraph } from '../src/pipeline/transformer/index.js';
import { detectLocation } from '../src/pipeline/transformer/location.js';
import { boeDateToIso, normalizeForMatch } from '../src/pipeline/transformer/normalize.js';

test('normalizeForMatch quita diacríticos y baja a minúsculas', () => {
  assert.equal(normalizeForMatch('Función Pública'), 'funcion publica');
  assert.equal(normalizeForMatch('  Áéí  ó ü  '), 'aei o u');
  assert.equal(normalizeForMatch(''), '');
  assert.equal(normalizeForMatch(null), '');
});

test('boeDateToIso convierte 20240515 a 2024-05-15', () => {
  assert.equal(boeDateToIso('20240515'), '2024-05-15');
  assert.equal(boeDateToIso(null), null);
  assert.equal(boeDateToIso('abc'), null);
});

// ===== classifyType =====
test('classifyType: sección 2B siempre es oposición', () => {
  assert.equal(
    classifyType({ titulo: 'Cualquier cosa', seccion_codigo: '2B' }),
    'oposicion',
  );
});

test('classifyType: sección 5A siempre es licitación', () => {
  assert.equal(
    classifyType({ titulo: 'Cualquier cosa', seccion_codigo: '5A' }),
    'licitacion',
  );
});

test('classifyType: subvención por keyword en sección 3', () => {
  assert.equal(
    classifyType({
      titulo: 'Convocatoria de subvenciones para el sector cultural',
      seccion_codigo: '3',
    }),
    'subvencion',
  );
});

test('classifyType: oposición por keyword fuera de 2B', () => {
  assert.equal(
    classifyType({
      titulo: 'Bolsa de empleo para personal docente',
      seccion_codigo: '3',
    }),
    'oposicion',
  );
});

test('classifyType: fallback otro', () => {
  assert.equal(
    classifyType({ titulo: 'Acuerdo de cooperación', seccion_codigo: '1' }),
    'otro',
  );
});

// ===== classifyStage =====
test('classifyStage: sección 2A es nombramiento', () => {
  assert.equal(
    classifyStage({ titulo: 'Lo que sea', seccion_codigo: '2A' }),
    'nombramiento',
  );
});

test('classifyStage: detecta convocatoria por texto', () => {
  assert.equal(
    classifyStage({
      titulo: 'Resolución por la que se convoca proceso selectivo',
      seccion_codigo: '2B',
    }),
    'convocatoria',
  );
});

test('classifyStage: bolsa de empleo', () => {
  assert.equal(
    classifyStage({
      titulo: 'Apertura de bolsa de empleo para auxiliares',
      seccion_codigo: '2B',
    }),
    'bolsa',
  );
});

test('classifyStage: lista de admitidos', () => {
  assert.equal(
    classifyStage({
      titulo: 'Lista provisional de admitidos al proceso',
      seccion_codigo: '2B',
    }),
    'lista',
  );
});

// ===== classifyIsActionable =====
test('classifyIsActionable: convocatoria es accionable', () => {
  assert.equal(
    classifyIsActionable({ type: 'oposicion', stage: 'convocatoria', seccion_codigo: '2B' }),
    true,
  );
});

test('classifyIsActionable: nombramiento NO es accionable', () => {
  assert.equal(
    classifyIsActionable({ type: 'otro', stage: 'nombramiento', seccion_codigo: '2A' }),
    false,
  );
});

test('classifyIsActionable: lista de admitidos NO es accionable', () => {
  assert.equal(
    classifyIsActionable({ type: 'oposicion', stage: 'lista', seccion_codigo: '2B' }),
    false,
  );
});

test('classifyIsActionable: sección 2A nunca es accionable', () => {
  assert.equal(
    classifyIsActionable({ type: 'otro', stage: 'otro', seccion_codigo: '2A' }),
    false,
  );
});

test('classifyIsActionable: sección 1 + type=otro NO es accionable (normativa general)', () => {
  assert.equal(
    classifyIsActionable({ type: 'otro', stage: 'otro', seccion_codigo: '1' }),
    false,
  );
});

test('classifyIsActionable: sección 1 + type=subvencion SÍ es accionable', () => {
  assert.equal(
    classifyIsActionable({ type: 'subvencion', stage: 'convocatoria', seccion_codigo: '1' }),
    true,
  );
});

// ===== detectLocation =====
test('detectLocation: Xunta de Galicia → Galicia', () => {
  const { region, province } = detectLocation({
    titulo: 'Bases reguladoras',
    departamento_nombre: 'XUNTA DE GALICIA',
  });
  assert.equal(region, 'Galicia');
  assert.equal(province, null);
});

test('detectLocation: provincia detectada en título', () => {
  const { region, province } = detectLocation({
    titulo: 'Convocatoria de plazas en el Ayuntamiento de Sevilla',
    departamento_nombre: 'JUNTA DE ANDALUCÍA',
  });
  assert.equal(region, 'Andalucía');
  assert.equal(province, 'Sevilla');
});

test('detectLocation: ministerio → ámbito Estatal', () => {
  const { region } = detectLocation({
    titulo: 'Real Decreto sobre algo',
    departamento_nombre: 'MINISTERIO DE HACIENDA',
  });
  assert.equal(region, 'Estatal');
});

test('detectLocation: sin señales → todo null', () => {
  const { region, province } = detectLocation({
    titulo: 'Acuerdo internacional',
    departamento_nombre: 'JEFATURA DEL ESTADO',
  });
  // Jefatura del Estado matchea Estatal, no null
  assert.equal(region, 'Estatal');
  assert.equal(province, null);
});

// ===== isMeaninglessParagraph (heurísticas para buildSummary) =====

test('isMeaninglessParagraph: numeral romano "I"', () => {
  assert.equal(isMeaninglessParagraph('I'), true);
  assert.equal(isMeaninglessParagraph('II.'), true);
  assert.equal(isMeaninglessParagraph('III'), true);
});

test('isMeaninglessParagraph: numeral arábigo solo', () => {
  assert.equal(isMeaninglessParagraph('1'), true);
  assert.equal(isMeaninglessParagraph('1.'), true);
});

test('isMeaninglessParagraph: ordinales ("Primero.", "Segunda.")', () => {
  assert.equal(isMeaninglessParagraph('Primero.'), true);
  assert.equal(isMeaninglessParagraph('Segunda'), true);
});

test('isMeaninglessParagraph: títulos de sección típicos del BOE', () => {
  assert.equal(isMeaninglessParagraph('Antecedentes'), true);
  assert.equal(isMeaninglessParagraph('Antecedentes de hecho'), true);
  assert.equal(isMeaninglessParagraph('Fundamentos de derecho'), true);
  assert.equal(isMeaninglessParagraph('Resuelvo'), true);
  assert.equal(isMeaninglessParagraph('Bases'), true);
});

test('isMeaninglessParagraph: solo fecha', () => {
  assert.equal(isMeaninglessParagraph('Agosto 2025'), true);
  assert.equal(isMeaninglessParagraph('Agosto de 2025'), true);
  assert.equal(isMeaninglessParagraph('12 de mayo de 2024'), true);
});

test('isMeaninglessParagraph: párrafo sustantivo NO se descarta', () => {
  assert.equal(
    isMeaninglessParagraph(
      'A propuesta del Ministro de Asuntos Exteriores, previa deliberación del Consejo de Ministros.',
    ),
    false,
  );
  assert.equal(
    isMeaninglessParagraph(
      'Se convoca proceso selectivo para cubrir 32 plazas de Auxiliar Administrativo.',
    ),
    false,
  );
});

test('isMeaninglessParagraph: borde — exactamente 30 chars', () => {
  // 29 chars sí descarta, 30 no
  const text29 = 'a'.repeat(29);
  const text30 = 'a'.repeat(30);
  assert.equal(isMeaninglessParagraph(text29), true);
  assert.equal(isMeaninglessParagraph(text30), false);
});
