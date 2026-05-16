import test from 'node:test';
import assert from 'node:assert/strict';
import { idParamSchema, patchUserSchema } from '../src/modules/admin/validation.js';

test('patchUserSchema: requiere al menos un campo', () => {
  assert.throws(() => patchUserSchema.parse({}));
});

test('patchUserSchema: solo role', () => {
  assert.deepEqual(patchUserSchema.parse({ role: 'admin' }), { role: 'admin' });
});

test('patchUserSchema: solo plan', () => {
  assert.deepEqual(patchUserSchema.parse({ plan: 'premium' }), { plan: 'premium' });
});

test('patchUserSchema: solo quota_used = 0', () => {
  assert.deepEqual(patchUserSchema.parse({ quota_used: 0 }), { quota_used: 0 });
});

test('patchUserSchema: role inválido falla', () => {
  assert.throws(() => patchUserSchema.parse({ role: 'superadmin' }));
});

test('patchUserSchema: plan inválido falla', () => {
  assert.throws(() => patchUserSchema.parse({ plan: 'enterprise' }));
});

test('patchUserSchema: quota_used negativo falla', () => {
  assert.throws(() => patchUserSchema.parse({ quota_used: -1 }));
});

test('idParamSchema: id positivo', () => {
  assert.equal(idParamSchema.parse({ id: '7' }).id, 7);
});

test('idParamSchema: id 0 falla', () => {
  assert.throws(() => idParamSchema.parse({ id: '0' }));
});
