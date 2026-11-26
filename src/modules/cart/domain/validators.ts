import { z } from 'zod';

export const addToCartSchema = z.object({
  variantId: z.string().trim().min(1, 'variantId obrigatório'),
  quantity: z.number().int().positive('Quantidade deve ser maior que zero'),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0, 'Quantidade não pode ser negativa'),
});

export const mergeCartsSchema = z.object({
  customerId: z.string().trim().min(1, 'customerId obrigatório'),
});
