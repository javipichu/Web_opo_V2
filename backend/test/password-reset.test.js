import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { changePasswordSchema } from '../src/modules/auth/validation.js';
import { generateTemporaryPassword } from '../src/lib/password.js';

// Valores de relleno generados en runtime (no son credenciales ni literales
// versionados). Sirven solo para ejercitar la validación de longitud del schema.
const sampleValid = () => randomBytes(9).toString('base64url'); // 12 chars (>= 8)
const sampleTooShort = () => 'x'.repeat(5); // < 8, claramente inválido

test('changePasswordSchema: solo new_password (modo forzado)', () => {
  const next = sampleValid();
  const r = changePasswordSchema.parse({ new_password: next });
  assert.equal(r.new_password, next);
  assert.equal(r.current_password, undefined);
});

test('changePasswordSchema: con current + new (modo voluntario)', () => {
  const current = sampleValid();
  const next = sampleValid();
  const r = changePasswordSchema.parse({ current_password: current, new_password: next });
  assert.equal(r.current_password, current);
  assert.equal(r.new_password, next);
});

test('changePasswordSchema: new_password demasiado corto falla', () => {
  assert.throws(() => changePasswordSchema.parse({ new_password: sampleTooShort() }));
});

test('changePasswordSchema: sin new_password falla', () => {
  assert.throws(() => changePasswordSchema.parse({ current_password: sampleValid() }));
});

test('generateTemporaryPassword: formato xxxx-xxxx-xxxx', () => {
  const p = generateTemporaryPassword();
  assert.match(p, /^[a-zA-Z0-9]{4}-[a-zA-Z0-9]{4}-[a-zA-Z0-9]{4}$/);
});

test('generateTemporaryPassword: sin caracteres confusos (0/O/1/l/I)', () => {
  for (let i = 0; i < 50; i++) {
    const p = generateTemporaryPassword();
    assert.doesNotMatch(p, /[0Ol1I]/, `temp pwd contiene char confuso: ${p}`);
  }
});

test('generateTemporaryPassword: no repite consecutivamente', () => {
  const a = generateTemporaryPassword();
  const b = generateTemporaryPassword();
  assert.notEqual(a, b);
});
