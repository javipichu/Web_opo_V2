import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAlertSchema,
  idParamSchema,
  alertFiltersSchema,
} from '../src/modules/alerts/validation.js';
import { maxAlertsFor, isUnlimitedAlerts } from '../src/config/plans.js';

// ===== plans =====

test('PLANS: free permite 3 alertas, premium ilimitadas', () => {
  assert.equal(maxAlertsFor('free'), 3);
  assert.equal(maxAlertsFor('premium'), -1);
  assert.equal(isUnlimitedAlerts('free'), false);
  assert.equal(isUnlimitedAlerts('premium'), true);
});

// ===== alertFiltersSchema =====

test('alertFiltersSchema: rechaza alerta sin ningún filtro', () => {
  assert.throws(() => alertFiltersSchema.parse({}));
});

test('alertFiltersSchema: acepta con solo type', () => {
  const r = alertFiltersSchema.parse({ type: 'oposicion' });
  assert.equal(r.type, 'oposicion');
});

test('alertFiltersSchema: acepta con solo search', () => {
  const r = alertFiltersSchema.parse({ search: 'enfermero' });
  assert.equal(r.search, 'enfermero');
});

test('alertFiltersSchema: acepta con is_actionable explícito', () => {
  const r = alertFiltersSchema.parse({ is_actionable: false });
  assert.equal(r.is_actionable, false);
});

test('alertFiltersSchema: from > to falla', () => {
  assert.throws(() =>
    alertFiltersSchema.parse({ from: '2024-12-01', to: '2024-01-01' }),
  );
});

// ===== createAlertSchema =====

test('createAlertSchema: completo', () => {
  const r = createAlertSchema.parse({
    name: 'Oposiciones Galicia',
    filters: { type: 'oposicion', region: 'Galicia' },
  });
  assert.equal(r.name, 'Oposiciones Galicia');
  assert.equal(r.filters.type, 'oposicion');
});

test('createAlertSchema: name vacío falla', () => {
  assert.throws(() =>
    createAlertSchema.parse({ name: '', filters: { type: 'oposicion' } }),
  );
});

test('createAlertSchema: filters vacíos falla', () => {
  assert.throws(() =>
    createAlertSchema.parse({ name: 'Vacía', filters: {} }),
  );
});

test('createAlertSchema: name > 60 chars falla', () => {
  assert.throws(() =>
    createAlertSchema.parse({
      name: 'a'.repeat(61),
      filters: { type: 'oposicion' },
    }),
  );
});

// ===== idParamSchema =====

test('idParamSchema: id positivo', () => {
  assert.equal(idParamSchema.parse({ id: '7' }).id, 7);
});

test('idParamSchema: id no positivo falla', () => {
  assert.throws(() => idParamSchema.parse({ id: '0' }));
});

// ===== buildItemsWhere + countItems (integración con DB existente) =====

test('countItems: cuenta items accionables totales', async () => {
  const { countItems } = await import('../src/modules/items/queries.js');
  const total = countItems({ is_actionable: true });
  // En la DB de pruebas hay 71 accionables tras Fase 3
  assert.ok(total > 0);
});

test('countItems: filtro por type oposicion', async () => {
  const { countItems } = await import('../src/modules/items/queries.js');
  const c = countItems({ type: 'oposicion' });
  assert.ok(c > 0);
});

test('countItems: con since=fecha futura devuelve 0', async () => {
  const { countItems } = await import('../src/modules/items/queries.js');
  const c = countItems({ type: 'oposicion' }, '2099-01-01 00:00:00');
  assert.equal(c, 0);
});

test('countItems: con since muy antiguo devuelve todos', async () => {
  const { countItems } = await import('../src/modules/items/queries.js');
  const total = countItems({ type: 'oposicion' });
  const since = countItems({ type: 'oposicion' }, '1900-01-01 00:00:00');
  assert.equal(since, total);
});
