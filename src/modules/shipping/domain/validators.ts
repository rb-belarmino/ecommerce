import { z } from 'zod';

export function normalizeCep(raw: string): string {
  return raw.replace(/\D/g, '');
}

export const quoteShippingSchema = z.object({
  postalCode: z
    .string()
    .transform(normalizeCep)
    .refine((v) => /^\d{8}$/.test(v), 'CEP inválido: informe 8 dígitos'),
  items: z
    .array(
      z.object({
        variantId: z.string().trim().min(1),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1, 'Informe ao menos um item para calcular o frete'),
});
