import type { StockReservation } from '../domain/entities';
import { reserveStockSchema } from '../domain/validators';
import type { CatalogCacheInvalidatorPort } from '../ports/cache-invalidator.port';
import type { InventoryRepositoryPort } from '../ports/inventory-repository.port';

export class ReserveStockUseCase {
  constructor(
    private readonly repository: InventoryRepositoryPort,
    private readonly cacheInvalidator?: CatalogCacheInvalidatorPort,
  ) {}

  async execute(rawInput: unknown): Promise<{ reservation: StockReservation; created: boolean }> {
    const parsed = reserveStockSchema.parse(rawInput);
    const expiresAt = new Date(Date.now() + parsed.ttlSeconds * 1000);

    const result = await this.repository.reserveStock({
      referenceId: parsed.referenceId,
      items: parsed.items,
      expiresAt,
    });

    if (result.crossedAvailabilityVariantIds.length > 0 && this.cacheInvalidator) {
      await this.cacheInvalidator.invalidateCatalog();
    }

    return result.data;
  }
}
