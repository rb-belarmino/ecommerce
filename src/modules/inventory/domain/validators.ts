import { z } from 'zod';

export const DEFAULT_RESERVATION_TTL_SECONDS = 900;

export const adjustStockSchema = z
  .object({
    type: z.enum(['INBOUND', 'OUTBOUND', 'ADJUSTMENT']),
    quantityDelta: z.number().int().refine((n) => n !== 0, {
      message: 'quantityDelta não pode ser zero',
    }),
    reason: z.string().trim().min(3, 'Motivo obrigatório (mínimo 3 caracteres)'),
    lowStockThreshold: z.number().int().min(0).nullable().optional(),
  })
  .refine(
    (data) => {
      if (data.type === 'INBOUND') return data.quantityDelta > 0;
      if (data.type === 'OUTBOUND') return data.quantityDelta < 0;
      return true;
    },
    {
      message: 'INBOUND exige delta positivo e OUTBOUND exige delta negativo',
      path: ['quantityDelta'],
    },
  );

export const reserveStockSchema = z.object({
  referenceId: z.string().trim().min(1, 'referenceId obrigatório'),
  ttlSeconds: z
    .number()
    .int()
    .positive()
    .max(86400)
    .default(DEFAULT_RESERVATION_TTL_SECONDS),
  items: z
    .array(
      z.object({
        variantId: z.string().trim().min(1),
        quantity: z.number().int().positive('Quantidade deve ser maior que zero'),
      }),
    )
    .min(1, 'Informe ao menos um SKU para reserva'),
});
