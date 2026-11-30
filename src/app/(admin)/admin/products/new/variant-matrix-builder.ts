import { buildCombinationKey } from '@/modules/catalog/domain/variant-matrix';

export interface ProductImageDraft {
  url: string;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface VariantFormRow {
  combinationKey: string;
  attributeValueIds: string[];
  label: string;
  sku: string;
  priceReais: string;
  promoPriceReais: string;
  initialStock: string;
  weightGrams: string;
  heightCm: string;
  widthCm: string;
  lengthCm: string;
  isActive: boolean;
  images: ProductImageDraft[];
}

export interface SelectedAttributeGroup {
  attributeId: string;
  attributeName: string;
  values: Array<{
    id: string;
    value: string;
    slug: string;
  }>;
}

export interface VariantDefaults {
  priceReais: string;
  weightGrams: string;
  heightCm: string;
  widthCm: string;
  lengthCm: string;
  initialStock: string;
}

export const DEFAULT_VARIANT_VALUES: VariantDefaults = {
  priceReais: '99.90',
  weightGrams: '300',
  heightCm: '5',
  widthCm: '20',
  lengthCm: '25',
  initialStock: '0',
};

export function slugifyText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseReaisToCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/\./g, (m, offset, str) => {
    // If string has comma, dots are thousand separators; otherwise dot is decimal
    return str.includes(',') ? '' : m;
  }).replace(',', '.');
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100);
}

export function buildSimpleVariantRow(
  productSlug: string,
  defaults: VariantDefaults = DEFAULT_VARIANT_VALUES,
): VariantFormRow {
  const baseSku = productSlug ? slugifyText(productSlug).toUpperCase() : 'PRODUTO';
  return {
    combinationKey: 'default',
    attributeValueIds: [],
    label: 'Padrão (produto simples)',
    sku: `${baseSku}-PADRAO`,
    priceReais: defaults.priceReais,
    promoPriceReais: '',
    initialStock: defaults.initialStock,
    weightGrams: defaults.weightGrams,
    heightCm: defaults.heightCm,
    widthCm: defaults.widthCm,
    lengthCm: defaults.lengthCm,
    isActive: true,
    images: [],
  };
}

export function buildAttributeCombinations(
  groups: SelectedAttributeGroup[],
): Array<{
  combinationKey: string;
  attributeValueIds: string[];
  label: string;
  skuSuffix: string;
}> {
  const nonEmpty = groups.filter((g) => g.values.length > 0);
  if (nonEmpty.length === 0) return [];

  let acc: Array<Array<{ id: string; value: string; slug: string }>> = [[]];
  for (const group of nonEmpty) {
    const next: Array<Array<{ id: string; value: string; slug: string }>> = [];
    for (const prefix of acc) {
      for (const val of group.values) {
        next.push([...prefix, val]);
      }
    }
    acc = next;
  }

  return acc.map((combo) => {
    const attributeValueIds = combo.map((v) => v.id);
    return {
      combinationKey: buildCombinationKey(attributeValueIds),
      attributeValueIds,
      label: combo.map((v) => v.value).join(' / '),
      skuSuffix: combo.map((v) => v.slug.toUpperCase()).join('-'),
    };
  });
}

export function mergeVariantMatrix(
  existingRows: VariantFormRow[],
  groups: SelectedAttributeGroup[],
  productSlug: string,
  defaults: VariantDefaults = DEFAULT_VARIANT_VALUES,
): VariantFormRow[] {
  const combinations = buildAttributeCombinations(groups);
  const existingByKey = new Map(existingRows.map((r) => [r.combinationKey, r]));
  const baseSku = productSlug ? slugifyText(productSlug).toUpperCase() : 'PROD';

  return combinations.map((combo) => {
    const prev = existingByKey.get(combo.combinationKey);
    if (prev) {
      return {
        ...prev,
        label: combo.label,
        attributeValueIds: combo.attributeValueIds,
      };
    }
    return {
      combinationKey: combo.combinationKey,
      attributeValueIds: combo.attributeValueIds,
      label: combo.label,
      sku: `${baseSku}-${combo.skuSuffix}`,
      priceReais: defaults.priceReais,
      promoPriceReais: '',
      initialStock: defaults.initialStock,
      weightGrams: defaults.weightGrams,
      heightCm: defaults.heightCm,
      widthCm: defaults.widthCm,
      lengthCm: defaults.lengthCm,
      isActive: true,
      images: [],
    };
  });
}
