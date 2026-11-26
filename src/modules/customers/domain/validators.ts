import { z } from 'zod';

export function normalizeCep(raw: string): string {
  return raw.replace(/\D/g, '');
}

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres'),
  email: z.string().trim().email('E-mail inválido').transform((v) => v.toLowerCase()),
  password: z.string().min(8, 'Senha deve ter ao menos 8 caracteres'),
  phone: z.string().trim().min(8).max(20).nullable().optional(),
  marketingOptIn: z.boolean().default(false),
});

export const loginSchema = z.object({
  email: z.string().trim().email('E-mail inválido').transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Senha obrigatória'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres'),
  phone: z.string().trim().min(8).max(20).nullable().optional(),
  marketingOptIn: z.boolean().optional(),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1, 'Rótulo obrigatório (ex.: Casa)'),
  recipientName: z.string().trim().min(2, 'Nome do destinatário obrigatório'),
  postalCode: z
    .string()
    .transform(normalizeCep)
    .refine((v) => /^\d{8}$/.test(v), 'CEP deve conter exatamente 8 dígitos'),
  street: z.string().trim().min(2, 'Logradouro obrigatório'),
  number: z.string().trim().min(1, 'Número obrigatório'),
  complement: z.string().trim().nullable().optional(),
  neighborhood: z.string().trim().min(2, 'Bairro obrigatório'),
  city: z.string().trim().min(2, 'Cidade obrigatória'),
  state: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => /^[A-Z]{2}$/.test(v), 'UF deve conter 2 letras'),
  isDefault: z.boolean().default(false),
});

export const updateAddressSchema = addressSchema.partial();

export const requestPasswordResetSchema = z.object({
  email: z.string().trim().email('E-mail inválido').transform((v) => v.toLowerCase()),
});

export const confirmPasswordResetSchema = z.object({
  token: z.string().trim().min(16, 'Token inválido'),
  newPassword: z.string().min(8, 'Nova senha deve ter ao menos 8 caracteres'),
});
