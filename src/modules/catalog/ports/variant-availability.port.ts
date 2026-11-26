import type { ProductVariant } from '../domain/entities';

/**
 * Porta de disponibilidade de variantes.
 * Na Spec 001 considera apenas `variant.isActive`.
 * Na Spec 002 (Estoque) será estendida para validar saldo em estoque real.
 */
export interface VariantAvailabilityPort {
  isVariantAvailable(variant: ProductVariant): Promise<boolean> | boolean;
}
