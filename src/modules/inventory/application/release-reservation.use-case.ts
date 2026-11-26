import type { StockReservation } from '../domain/entities';
import type { CatalogCacheInvalidatorPort } from '../ports/cache-invalidator.port';
import type { InventoryRepositoryPort } from '../ports/inventory-repository.port';

export class ReleaseReservationUseCase {
  constructor(
    private readonly repository: InventoryRepositoryPort,
    private readonly cacheInvalidator?: CatalogCacheInvalidatorPort,
  ) {}

  async execute(referenceId: string): Promise<StockReservation> {
    const result = await this.repository.releaseReservation(referenceId);
    if (result.crossedAvailabilityVariantIds.length > 0 && this.cacheInvalidator) {
      await this.cacheInvalidator.invalidateCatalog();
    }
    return result.data;
  }
}
