import { z } from 'zod';

export const validateCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Informe o código do cupom')
    .transform((v) => v.toUpperCase()),
  subtotalCents: z.number().int().min(0),
});
