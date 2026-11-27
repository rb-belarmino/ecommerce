import { z } from 'zod';

export const createPaymentSchema = z.object({
  orderNumber: z.string().trim().min(3, 'Número do pedido obrigatório'),
  method: z.enum(['PIX', 'CHECKOUT_PRO']),
  token: z.string().optional(),
});
