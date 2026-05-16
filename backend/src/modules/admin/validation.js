import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

// Cualquier campo es opcional, pero al menos uno debe llegar.
export const patchUserSchema = z
  .object({
    role: z.enum(['user', 'admin']).optional(),
    plan: z.enum(['free', 'premium']).optional(),
    quota_used: z.number().int().min(0).optional(),
  })
  .refine((v) => v.role !== undefined || v.plan !== undefined || v.quota_used !== undefined, {
    message: 'Debe incluir al menos role, plan o quota_used',
  });
