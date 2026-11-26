import type { CatalogCacheInvalidatorPort } from '../ports/cache-invalidator.port';
import type { InventoryRepositoryPort } from '../ports/inventory-repository.port';

export class ExpireReservationsUseCase {
  constructor(
    private readonly repository: InventoryRepositoryPort,
    private readonly cacheInvalidator?: CatalogCacheInvalidatorPort,
  ) {}

  async execute(): Promise<{ expiredCount: number }> {
    const result = await this.repository.expireStaleReservations();
    if (result.crossedAvailabilityVariantIds.length > 0 && this.cacheInvalidator) {
      await this.cacheInvalidator.invalidateCatalog();
    }
    return { expiredCount: result.data };
  }
}
