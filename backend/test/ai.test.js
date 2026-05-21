import test from 'node:test';
import assert from 'node:assert/strict';
import { assertValidProvider, emptyFields } from '../src/ai/provider.js';
import { mockProvider } from '../src/ai/providers/mock.js';
import { availableProviders, getAIProvider } from '../src/ai/index.js';

test('emptyFields: forma estable con todas las claves a null', () => {
  assert.deepEqual(emptyFields(), {
    plazas: null,
    plazo: null,
    requisitos: null,
    titulacion: null,
    grupo: null,
    tasa: null,
  });
});

test('assertValidProvider: acepta un proveedor válido', () => {
  assert.doesNotThrow(() => assertValidProvider(mockProvider));
});

test('assertValidProvider: rechaza objeto sin name', () => {
  assert.throws(() => assertValidProvider({ enrichItem() {}, chat() {} }));
});

test('assertValidProvider: rechaza si falta enrichItem', () => {
  assert.throws(() => assertValidProvider({ name: 'x', chat() {} }));
});

test('assertValidProvider: rechaza si falta chat', () => {
  assert.throws(() => assertValidProvider({ name: 'x', enrichItem() {} }));
});

test('assertValidProvider: rechaza null', () => {
  assert.throws(() => assertValidProvider(null));
});

test('getAIProvider: devuelve mock por nombre', () => {
  const p = getAIProvider('mock');
  assert.equal(p.name, 'mock');
});

test('getAIProvider: lanza con proveedor desconocido', () => {
  assert.throws(() => getAIProvider('inexistente'));
});

test('availableProviders: incluye mock', () => {
  assert.ok(availableProviders().includes('mock'));
});

test('mockProvider.enrichItem: devuelve la forma del contrato', async () => {
  const r = await mockProvider.enrichItem({ id: 1, type: 'oposicion', title: 'Plazas de auxiliar' });
  assert.ok(typeof r.summary === 'string');
  assert.ok(r.summary.startsWith('[mock]'));
  assert.deepEqual(Object.keys(r.fields).sort(), [
    'grupo',
    'plazas',
    'plazo',
    'requisitos',
    'tasa',
    'titulacion',
  ]);
  assert.ok(Array.isArray(r.tags));
});

test('mockProvider.chat: devuelve reply', async () => {
  const r = await mockProvider.chat(
    { id: 1, title: 'Convocatoria X' },
    [{ role: 'user', content: '¿Puedo presentarme con FP2?' }],
  );
  assert.ok(typeof r.reply === 'string');
  assert.ok(r.reply.includes('[mock]'));
});
