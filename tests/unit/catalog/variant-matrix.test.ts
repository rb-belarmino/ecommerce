import { describe, expect, it } from 'vitest';
import type { Product, ProductVariant } from '@/modules/catalog/domain/entities';
import {
  buildCombinationKey,
  computePriceSummary,
  getAutoSelectVariantId,
  resolveProductImages,
  resolveVariantSelection,
} from '@/modules/catalog/domain/variant-matrix';

function makeVariant(overrides: Partial<ProductVariant> = {}): ProductVariant {
  return {
    id: 'var_1',
    productId: 'prod_1',
    sku: 'SKU-1',
    combinationKey: 'default',
    priceCents: 10000,
    promoPriceCents: null,
    weightGrams: 200,
    heightCm: 5,
    widthCm: 20,
    lengthCm: 25,
    isActive: true,
    attributeValues: [],
    images: [],
    ...overrides,
  };
}

function makeVariableProduct(): Product {
  return {
    id: 'prod_1',
    title: 'Camiseta Teste',
    slug: 'camiseta-teste',
    description: 'Desc',
    status: 'ACTIVE',
    categoryId: 'cat_1',
    category: { id: 'cat_1', name: 'Camisetas', slug: 'camisetas' },
    defaultImages: [
      { id: 'img_def_2', productId: 'prod_1', variantId: null, url: '/def-2.jpg', altText: null, sortOrder: 2, isPrimary: false },
      { id: 'img_def_1', productId: 'prod_1', variantId: null, url: '/def-1.jpg', altText: null, sortOrder: 1, isPrimary: true },
    ],
    variants: [
      makeVariant({
        id: 'v_azul_p',
        sku: 'CAM-AZU-P',
        combinationKey: buildCombinationKey(['val_azul', 'val_p']),
        priceCents: 9000,
        promoPriceCents: 7990,
        attributeValues: [
          { attributeId: 'attr_cor', attributeName: 'Cor', attributeSlug: 'cor', displayType: 'COLOR_SWATCH', valueId: 'val_azul', value: 'Azul', valueSlug: 'azul', colorHex: '#00f' },
          { attributeId: 'attr_tam', attributeName: 'Tamanho', attributeSlug: 'tamanho', displayType: 'TEXT', valueId: 'val_p', value: 'P', valueSlug: 'p', colorHex: null },
        ],
        images: [
          { id: 'img_v_1', productId: 'prod_1', variantId: 'v_azul_p', url: '/azul-p.jpg', altText: null, sortOrder: 0, isPrimary: true },
        ],
      }),
      makeVariant({
        id: 'v_azul_m',
        sku: 'CAM-AZU-M',
        combinationKey: buildCombinationKey(['val_azul', 'val_m']),
        priceCents: 9000,
        attributeValues: [
          { attributeId: 'attr_cor', attributeName: 'Cor', attributeSlug: 'cor', displayType: 'COLOR_SWATCH', valueId: 'val_azul', value: 'Azul', valueSlug: 'azul', colorHex: '#00f' },
          { attributeId: 'attr_tam', attributeName: 'Tamanho', attributeSlug: 'tamanho', displayType: 'TEXT', valueId: 'val_m', value: 'M', valueSlug: 'm', colorHex: null },
        ],
      }),
      makeVariant({
        id: 'v_preto_p',
        sku: 'CAM-PRT-P',
        combinationKey: buildCombinationKey(['val_preto', 'val_p']),
        priceCents: 9500,
        isActive: false,
        attributeValues: [
          { attributeId: 'attr_cor', attributeName: 'Cor', attributeSlug: 'cor', displayType: 'COLOR_SWATCH', valueId: 'val_preto', value: 'Preto', valueSlug: 'preto', colorHex: '#000' },
          { attributeId: 'attr_tam', attributeName: 'Tamanho', attributeSlug: 'tamanho', displayType: 'TEXT', valueId: 'val_p', value: 'P', valueSlug: 'p', colorHex: null },
        ],
      }),
    ],
  };
}

describe('variant-matrix domain rules', () => {
  it('gera combinationKey determinística independente da ordem', () => {
    expect(buildCombinationKey([])).toBe('default');
    expect(buildCombinationKey(['b', 'a', 'b'])).toBe('a|b');
    expect(buildCombinationKey(['a', 'b'])).toBe('a|b');
  });

  it('calcula priceSummary como FROM quando há preços efetivos distintos e UNAVAILABLE quando não há variantes ativas', () => {
    const product = makeVariableProduct();
    expect(computePriceSummary(product.variants, (v) => v.isActive)).toEqual({
      mode: 'FROM',
      minEffectivePriceCents: 7990,
      hasPromo: true,
    });

    expect(computePriceSummary(product.variants, () => false)).toEqual({
      mode: 'UNAVAILABLE',
      minEffectivePriceCents: null,
      hasPromo: false,
    });
  });

  it('calcula priceSummary como SINGLE quando todas as variantes ativas têm o mesmo preço efetivo', () => {
    const variants = [
      makeVariant({ id: 'v1', priceCents: 5000 }),
      makeVariant({ id: 'v2', priceCents: 5000 }),
    ];
    expect(computePriceSummary(variants, (v) => v.isActive)).toEqual({
      mode: 'SINGLE',
      minEffectivePriceCents: 5000,
      hasPromo: false,
    });
  });

  it('faz fallback para imagens do produto pai ordenadas por sortOrder quando variante não tem imagens', () => {
    const product = makeVariableProduct();
    const imgsWithVariant = resolveProductImages(product, product.variants[0]);
    expect(imgsWithVariant.map((i) => i.url)).toEqual(['/azul-p.jpg']);

    const imgsFallback = resolveProductImages(product, product.variants[1]);
    expect(imgsFallback.map((i) => i.url)).toEqual(['/def-1.jpg', '/def-2.jpg']);
  });

  it('não pré-seleciona variante em produto variável e pré-seleciona apenas em produto de variante única', () => {
    const variableProduct = makeVariableProduct();
    expect(getAutoSelectVariantId(variableProduct, (v) => v.isActive)).toBeNull();

    const simpleProduct: Product = {
      ...variableProduct,
      variants: [makeVariant({ id: 'v_only', attributeValues: [] })],
    };
    expect(getAutoSelectVariantId(simpleProduct, (v) => v.isActive)).toBe('v_only');
  });

  it('resolve seleção parcial indicando opções compatíveis e bloqueando combinações inativas', () => {
    const product = makeVariableProduct();

    // Selecionou Preto: apenas P existe, mas está inativa -> nenhum tamanho compatível
    const partialPreto = resolveVariantSelection(
      product,
      { attr_cor: 'val_preto' },
      (v) => v.isActive,
    );
    expect(partialPreto.isCompleteSelection).toBe(false);
    expect(partialPreto.matchedVariant).toBeNull();
    expect(partialPreto.compatibleValueIdsByAttribute.attr_tam).toEqual([]);

    // Selecionou Azul + P -> encontra v_azul_p
    const fullAzulP = resolveVariantSelection(
      product,
      { attr_cor: 'val_azul', attr_tam: 'val_p' },
      (v) => v.isActive,
    );
    expect(fullAzulP.isCompleteSelection).toBe(true);
    expect(fullAzulP.matchedVariant?.sku).toBe('CAM-AZU-P');
  });
});
