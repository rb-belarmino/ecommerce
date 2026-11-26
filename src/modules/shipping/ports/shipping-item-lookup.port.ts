export interface VariantShippingMetrics {
  variantId: string;
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  lengthCm: number;
}

export interface ShippingItemLookupPort {
  findVariantsDimensions(
    variantIds: string[],
  ): Promise<Record<string, VariantShippingMetrics>>;
}
