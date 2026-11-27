import { z } from 'zod';
import { addressSchema } from '@/modules/customers/domain/validators';

export const placeOrderSchema = z
  .object({
    contact: z.object({
      name: z.string().trim().min(2, 'Nome obrigatório'),
      email: z.string().trim().email('E-mail inválido').transform((v) => v.toLowerCase()),
      phone: z.string().trim().min(8).max(20).nullable().optional(),
    }),
    addressId: z.string().trim().min(1).optional(),
    address: addressSchema.omit({ label: true, isDefault: true }).optional(),
    shipping: z.object({
      provider: z.string().trim().min(1),
      serviceCode: z.string().trim().min(1),
    }),
    couponCode: z.string().trim().min(1).nullable().optional(),
  })
  .refine((data) => Boolean(data.addressId || data.address), {
    message: 'Informe um endereço salvo ou preencha o endereço de entrega.',
    path: ['address'],
  });

export const transitionOrderStatusSchema = z.object({
  toStatus: z.enum([
    'PENDING_PAYMENT',
    'PAID',
    'PREPARING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
    'REFUNDED',
  ]),
  trackingCode: z.string().trim().min(3).nullable().optional(),
});

export const claimGuestOrderSchema = z.object({
  password: z.string().min(8, 'Senha deve ter ao menos 8 caracteres'),
  marketingOptIn: z.boolean().default(false),
});
