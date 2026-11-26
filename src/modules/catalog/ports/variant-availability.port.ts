import type { ProductVariant } from '../domain/entities';

export interface VariantAvailabilityDetail {
  isAvailable: boolean;
  availableQuantity: number | null;
  isLowStock: boolean;
}

/**
 * Porta de disponibilidade de variantes.
 * Na Spec 002 (Estoque) é implementada por InventoryAvailabilityAdapter,
 * mantendo o catálogo desacoplado das tabelas internas de inventário.
 */
export interface VariantAvailabilityPort {
  isVariantAvailable(variant: ProductVariant): Promise<boolean> | boolean;
  getAvailabilityDetails?(
    variants: ProductVariant[],
  ): Promise<Record<string, VariantAvailabilityDetail>>;
}
