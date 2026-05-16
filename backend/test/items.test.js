import test from 'node:test';
import assert from 'node:assert/strict';
import {
  idParamSchema,
  isFilteredQuery,
  listQuerySchema,
} from '../src/modules/items/validation.js';

// ===== validation: listQuerySchema =====

test('listQuerySchema: defaults sin params', () => {
  const r = listQuerySchema.parse({});
  assert.equal(r.is_actionable, true);
  assert.equal(r.limit, 20);
  assert.equal(r.offset, 0);
});

test('listQuerySchema: coerce strings desde query string', () => {
  const r = listQuerySchema.parse({ limit: '5', offset: '10', is_actionable: 'false' });
  assert.equal(r.limit, 5);
  assert.equal(r.offset, 10);
  assert.equal(r.is_actionable, false);
});

test('listQuerySchema: limit > 50 falla', () => {
  assert.throws(() => listQuerySchema.parse({ limit: '500' }));
});

test('listQuerySchema: type fuera del enum falla', () => {
  assert.throws(() => listQuerySchema.parse({ type: 'cualquier_cosa' }));
});

test('listQuerySchema: search corto falla', () => {
  assert.throws(() => listQuerySchema.parse({ search: 'a' }));
});

test('listQuerySchema: from > to falla', () => {
  assert.throws(() =>
    listQuerySchema.parse({ from: '2024-12-01', to: '2024-01-01' }),
  );
});

test('listQuerySchema: from <= to ok', () => {
  const r = listQuerySchema.parse({ from: '2024-01-01', to: '2024-12-31' });
  assert.equal(r.from, '2024-01-01');
  assert.equal(r.to, '2024-12-31');
});

test('listQuerySchema: fecha mal formada falla', () => {
  assert.throws(() => listQuerySchema.parse({ from: '01/05/2024' }));
});

// ===== validation: idParamSchema =====

test('idParamSchema: id coercionado desde string', () => {
  assert.equal(idParamSchema.parse({ id: '42' }).id, 42);
});

test('idParamSchema: id no positivo falla', () => {
  assert.throws(() => idParamSchema.parse({ id: '0' }));
  assert.throws(() => idParamSchema.parse({ id: '-1' }));
});

// ===== isFilteredQuery =====

test('isFilteredQuery: query vacía no filtra', () => {
  assert.equal(isFilteredQuery({}), false);
});

test('isFilteredQuery: solo paginación no filtra', () => {
  assert.equal(isFilteredQuery({ limit: '10', offset: '0' }), false);
});

test('isFilteredQuery: is_actionable solo NO dispara cuota (toggle)', () => {
  assert.equal(isFilteredQuery({ is_actionable: 'false' }), false);
});

test('isFilteredQuery: search dispara cuota', () => {
  assert.equal(isFilteredQuery({ search: 'auxiliar' }), true);
});

test('isFilteredQuery: type dispara cuota', () => {
  assert.equal(isFilteredQuery({ type: 'oposicion' }), true);
});

test('isFilteredQuery: from/to dispara cuota', () => {
  assert.equal(isFilteredQuery({ from: '2024-01-01' }), true);
  assert.equal(isFilteredQuery({ to: '2024-12-31' }), true);
});

test('isFilteredQuery: valor vacío en filtro NO cuenta', () => {
  assert.equal(isFilteredQuery({ type: '' }), false);
});
