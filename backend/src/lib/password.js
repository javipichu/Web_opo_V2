import bcrypt from 'bcrypt';
import { randomInt } from 'node:crypto';

const ROUNDS = 10;

// Alfabeto sin caracteres confusos visualmente: sin 0/O, 1/l/I.
// Se genera con randomInt (CSPRNG), no Math.random.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const hashPassword = (plain) => bcrypt.hash(plain, ROUNDS);

export const verifyPassword = (plain, hash) => bcrypt.compare(plain, hash);

// Hash "señuelo" para el login cuando el email no existe: ejecutar un compare
// contra él iguala el coste temporal y evita enumerar cuentas por timing.
// Se genera en arranque (no es un literal en el código) para no disparar
// escáneres de secretos. No corresponde a ninguna contraseña real.
export const DUMMY_HASH = bcrypt.hashSync(`no-account-${Date.now()}`, ROUNDS);

// Contraseña temporal de 12 chars en grupos de 4 separados por guiones.
// Ej: "Hx7n-pK3q-M2vR". Legible, comunicable por teléfono o WhatsApp.
export function generateTemporaryPassword() {
  const chars = [];
  for (let i = 0; i < 12; i++) {
    chars.push(ALPHABET[randomInt(0, ALPHABET.length)]);
  }
  return `${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}
