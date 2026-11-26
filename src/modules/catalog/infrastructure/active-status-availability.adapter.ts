import type { ProductVariant } from '../domain/entities';
import type { VariantAvailabilityPort } from '../ports/variant-availability.port';

export class ActiveStatusAvailabilityAdapter implements VariantAvailabilityPort {
  isVariantAvailable(variant: ProductVariant): boolean {
    return variant.isActive;
  }
}
