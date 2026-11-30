import { z } from 'zod';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;

export const listProductsQuerySchema = z.object({
  categorySlug: z.string().regex(slugRegex).optional(),
  attributeValues: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres'),
  slug: z.string().trim().regex(slugRegex, 'Slug deve estar em formato kebab-case'),
  description: z.string().trim().nullable().optional(),
  parentId: z.string().min(1).nullable().optional(),
  isActive: z.boolean().default(true),
});

export const createAttributeSchema = z.object({
  name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres'),
  slug: z.string().trim().regex(slugRegex, 'Slug deve estar em formato kebab-case'),
  displayType: z.enum(['TEXT', 'COLOR_SWATCH']).default('TEXT'),
  values: z
    .array(
      z.object({
        value: z.string().trim().min(1, 'Valor obrigatório'),
        slug: z.string().trim().regex(slugRegex, 'Slug inválido'),
        colorHex: z.string().regex(hexColorRegex, 'Cor hexadecimal inválida').nullable().optional(),
      }),
    )
    .min(1, 'Informe ao menos um valor de atributo'),
});

const imageUrlSchema = z
  .string()
  .trim()
  .min(1, 'Informe a URL ou caminho da imagem')
  .refine(
    (value) => value.startsWith('/') || /^https?:\/\/.+/i.test(value),
    'URL de imagem inválida (use https://... ou /caminho/...)',
  );

export const imageInputSchema = z.object({
  url: imageUrlSchema,
  altText: z.string().trim().nullable().optional(),
  sortOrder: z.number().int().min(0).default(0),
  isPrimary: z.boolean().default(false),
});

export const createProductVariantSchema = z
  .object({
    sku: z.string().trim().min(2, 'SKU obrigatório'),
    priceCents: z.number().int().positive('Preço regular deve ser maior que zero'),
    promoPriceCents: z.number().int().positive('Preço promocional deve ser positivo').nullable().optional(),
    weightGrams: z.number().int().positive('Peso deve ser maior que zero'),
    heightCm: z.number().int().positive('Altura deve ser maior que zero'),
    widthCm: z.number().int().positive('Largura deve ser maior que zero'),
    lengthCm: z.number().int().positive('Comprimento deve ser maior que zero'),
    isActive: z.boolean().default(true),
    attributeValueIds: z.array(z.string().min(1)).default([]),
    images: z.array(imageInputSchema).default([]),
  })
  .refine(
    (v) => v.promoPriceCents == null || v.promoPriceCents < v.priceCents,
    {
      message: 'Preço promocional deve ser menor que o preço regular',
      path: ['promoPriceCents'],
    },
  );

export const createProductSchema = z.object({
  title: z.string().trim().min(2, 'Título obrigatório'),
  slug: z.string().trim().regex(slugRegex, 'Slug deve estar em formato kebab-case'),
  description: z.string().trim().min(1, 'Descrição obrigatória'),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']).default('DRAFT'),
  categoryId: z.string().min(1, 'Categoria obrigatória'),
  defaultImages: z.array(imageInputSchema).default([]),
  variants: z.array(createProductVariantSchema).min(1, 'Produto deve ter ao menos 1 variante'),
});
