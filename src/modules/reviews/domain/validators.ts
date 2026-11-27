import { z } from 'zod';

export const createReviewSchema = z.object({
  rating: z
    .number()
    .int('A nota deve ser um número inteiro.')
    .min(1, 'A nota mínima é 1.')
    .max(5, 'A nota máxima é 5.'),
  title: z.string().trim().max(120, 'Título deve ter no máximo 120 caracteres.').optional().nullable(),
  comment: z
    .string()
    .trim()
    .min(5, 'Escreva um comentário com pelo menos 5 caracteres.')
    .max(1000, 'O comentário deve ter no máximo 1000 caracteres.'),
});

export const moderateReviewSchema = z.object({
  isApproved: z.boolean(),
});
