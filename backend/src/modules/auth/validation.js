import { z } from 'zod';

const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(8).max(100);

export const registerSchema = z.object({ email, password });
export const loginSchema = z.object({ email, password });

// change-password tiene dos modos:
//  - voluntario: requiere current_password + new_password
//  - forzado (tras reset por admin): solo new_password
// El backend valida en service según must_change_password del usuario actual.
export const changePasswordSchema = z.object({
  current_password: password.optional(),
  new_password: password,
});
