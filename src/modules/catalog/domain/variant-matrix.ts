import type {
  AttributeDisplayType,
  Product,
  ProductImage,
  ProductVariant,
} from './entities';

export interface PriceSummary {
  mode: 'SINGLE' | 'FROM' | 'UNAVAILABLE';
  minEffectivePriceCents: number | null;
  hasPromo: boolean;
}

export interface ProductAttributeGroup {
  id: string;
  name: string;
  slug: string;
  displayType: AttributeDisplayType;
  values: Array<{
    id: string;
    value: string;
    slug: string;
    colorHex: string | null;
  }>;
}

export function buildCombinationKey(attributeValueIds: string[]): string {
  if (attributeValueIds.length === 0) return 'default';
  return Array.from(new Set(attributeValueIds)).sort().join('|');
}

export function getEffectivePriceCents(variant: ProductVariant): number {
  return variant.promoPriceCents ?? variant.priceCents;
}

export function computePriceSummary(
  variants: ProductVariant[],
  isAvailableFn: (variant: ProductVariant) => boolean,
): PriceSummary {
  const available = variants.filter(isAvailableFn);
  if (available.length === 0) {
    return { mode: 'UNAVAILABLE', minEffectivePriceCents: null, hasPromo: false };
  }

  const effectivePrices = available.map(getEffectivePriceCents);
  const minPrice = Math.min(...effectivePrices);
  const maxPrice = Math.max(...effectivePrices);
  const hasPromo = available.some(
    (v) => v.promoPriceCents !== null && v.promoPriceCents < v.priceCents,
  );

  return {
    mode: minPrice === maxPrice ? 'SINGLE' : 'FROM',
    minEffectivePriceCents: minPrice,
    hasPromo,
  };
}

export function resolveProductImages(
  product: Pick<Product, 'defaultImages'>,
  selectedVariant?: Pick<ProductVariant, 'images'> | null,
): ProductImage[] {
  const source =
    selectedVariant && selectedVariant.images.length > 0
      ? selectedVariant.images
      : product.defaultImages;

  return [...source].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function extractProductAttributes(product: Product): ProductAttributeGroup[] {
  const groups = new Map<string, ProductAttributeGroup>();

  for (const variant of product.variants) {
    for (const opt of variant.attributeValues) {
      let group = groups.get(opt.attributeId);
      if (!group) {
        group = {
          id: opt.attributeId,
          name: opt.attributeName,
          slug: opt.attributeSlug,
          displayType: opt.displayType,
          values: [],
        };
        groups.set(opt.attributeId, group);
      }
      if (!group.values.some((v) => v.id === opt.valueId)) {
        group.values.push({
          id: opt.valueId,
          value: opt.value,
          slug: opt.valueSlug,
          colorHex: opt.colorHex,
        });
      }
    }
  }

  return Array.from(groups.values());
}

export function getAutoSelectVariantId(
  product: Product,
  isAvailableFn: (variant: ProductVariant) => boolean,
): string | null {
  if (product.variants.length !== 1) return null;
  const [onlyVariant] = product.variants;
  if (onlyVariant.attributeValues.length > 0) return null;
  return isAvailableFn(onlyVariant) ? onlyVariant.id : null;
}

export interface VariantSelectionResolution {
  isCompleteSelection: boolean;
  matchedVariant: ProductVariant | null;
  compatibleValueIdsByAttribute: Record<string, string[]>;
}

/**
 * Resolve seleção parcial ou completa de atributos na PDP,
 * indicando quais valores de cada atributo levam a pelo menos uma variante disponível.
 */
export function resolveVariantSelection(
  product: Product,
  selectedByAttribute: Record<string, string>,
  isAvailableFn: (variant: ProductVariant) => boolean,
): VariantSelectionResolution {
  const attributes = extractProductAttributes(product);
  const availableVariants = product.variants.filter(isAvailableFn);

  const compatibleValueIdsByAttribute: Record<string, string[]> = {};
  for (const attr of attributes) {
    const compatibleIds = new Set<string>();
    for (const val of attr.values) {
      const candidateSelection = { ...selectedByAttribute, [attr.id]: val.id };
      const matchesAny = availableVariants.some((variant) =>
        Object.entries(candidateSelection).every(([attrId, valId]) =>
          variant.attributeValues.some(
            (av) => av.attributeId === attrId && av.valueId === valId,
          ),
        ),
      );
      if (matchesAny) {
        compatibleIds.add(val.id);
      }
    }
    compatibleValueIdsByAttribute[attr.id] = Array.from(compatibleIds);
  }

  if (attributes.length === 0) {
    const autoId = getAutoSelectVariantId(product, isAvailableFn);
    const matched = autoId
      ? product.variants.find((v) => v.id === autoId) ?? null
      : null;
    return {
      isCompleteSelection: true,
      matchedVariant: matched,
      compatibleValueIdsByAttribute,
    };
  }

  const isCompleteSelection = attributes.every((a) => Boolean(selectedByAttribute[a.id]));
  if (!isCompleteSelection) {
    return {
      isCompleteSelection: false,
      matchedVariant: null,
      compatibleValueIdsByAttribute,
    };
  }

  const selectedIds = attributes.map((a) => selectedByAttribute[a.id]);
  const key = buildCombinationKey(selectedIds);
  const matchedVariant =
    availableVariants.find((v) => v.combinationKey === key) ?? null;

  return {
    isCompleteSelection: true,
    matchedVariant,
    compatibleValueIdsByAttribute,
  };
}
