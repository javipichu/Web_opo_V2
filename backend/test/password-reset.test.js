import test from 'node:test';
import assert from 'node:assert/strict';
import { changePasswordSchema } from '../src/modules/auth/validation.js';
import { generateTemporaryPassword } from '../src/lib/password.js';

test('changePasswordSchema: solo new_password (modo forzado)', () => {
  const r = changePasswordSchema.parse({ new_password: 'nuevaPassFuerte' });
  assert.equal(r.new_password, 'nuevaPassFuerte');
  assert.equal(r.current_password, undefined);
});

test('changePasswordSchema: con current + new (modo voluntario)', () => {
  const r = changePasswordSchema.parse({
    current_password: 'oldPassFuerte',
    new_password: 'newPassFuerte',
  });
  assert.equal(r.current_password, 'oldPassFuerte');
  assert.equal(r.new_password, 'newPassFuerte');
});

test('changePasswordSchema: new_password < 8 falla', () => {
  assert.throws(() => changePasswordSchema.parse({ new_password: 'abc' }));
});

test('changePasswordSchema: sin new_password falla', () => {
  assert.throws(() => changePasswordSchema.parse({ current_password: 'oldPassFuerte' }));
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
