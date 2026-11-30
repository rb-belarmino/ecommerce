import { z } from 'zod';
import { imageInputSchema } from '@/modules/catalog/domain/validators';

export const adminOrderTransitionSchema = z
  .object({
    targetStatus: z.enum([
      'PENDING_PAYMENT',
      'PAID',
      'PREPARING',
      'SHIPPED',
      'DELIVERED',
      'CANCELLED',
      'REFUNDED',
    ]),
    trackingCode: z.string().trim().max(120).optional().nullable(),
    reason: z.string().trim().max(240).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.targetStatus === 'SHIPPED' && (!data.trackingCode || data.trackingCode.length < 3)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['trackingCode'],
        message: 'Informe o código de rastreio para marcar o pedido como enviado.',
      });
    }
  });

export const adminStockAdjustSchema = z.object({
  delta: z
    .number()
    .int('A quantidade deve ser um número inteiro.')
    .refine((v) => v !== 0, 'O ajuste de estoque não pode ser zero.'),
  reason: z.string().trim().min(3, 'Informe o motivo do ajuste (mínimo 3 caracteres).').max(240),
});

export const adminProductUpdateSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().min(1).optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']).optional(),
  categoryId: z.string().min(1).optional(),
  defaultImages: z.array(imageInputSchema).optional(),
  variants: z
    .array(
      z.object({
        id: z.string().min(1),
        priceCents: z.number().int().positive(),
        promoPriceCents: z.number().int().positive().nullable().optional(),
        weightGrams: z.number().int().positive(),
        heightCm: z.number().int().positive(),
        widthCm: z.number().int().positive(),
        lengthCm: z.number().int().positive(),
        isActive: z.boolean(),
      }),
    )
    .optional(),
});

export const adminCouponCreateSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, 'Código deve ter ao menos 3 caracteres.')
      .max(40)
      .transform((v) => v.toUpperCase()),
    type: z.enum(['PERCENTAGE', 'FIXED']),
    value: z.number().int().positive('Valor do desconto deve ser maior que zero.'),
    minOrderCents: z.number().int().nonnegative().nullable().optional(),
    maxUses: z.number().int().positive().nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    isActive: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'PERCENTAGE' && data.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Desconto percentual não pode exceder 100%.',
      });
    }
  });

export const adminCouponUpdateSchema = z
  .object({
    type: z.enum(['PERCENTAGE', 'FIXED']).optional(),
    value: z.number().int().positive().optional(),
    minOrderCents: z.number().int().nonnegative().nullable().optional(),
    maxUses: z.number().int().positive().nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'PERCENTAGE' && data.value !== undefined && data.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Desconto percentual não pode exceder 100%.',
      });
    }
  });
