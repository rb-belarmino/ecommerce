export interface CartVariantSnapshot {
  variantId: string;
  sku: string;
  productTitle: string;
  productSlug: string;
  attributesSummary: string;
  imageUrl: string | null;
  effectivePriceCents: number;
  isAvailable: boolean;
  availableQuantity: number;
}

export interface CartVariantLookupPort {
  findVariantsByIds(variantIds: string[]): Promise<Record<string, CartVariantSnapshot>>;
}
