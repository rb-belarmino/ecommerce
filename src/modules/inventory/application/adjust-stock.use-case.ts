import type { StockItem } from '../domain/entities';
import { adjustStockSchema } from '../domain/validators';
import type { CatalogCacheInvalidatorPort } from '../ports/cache-invalidator.port';
import type { InventoryRepositoryPort } from '../ports/inventory-repository.port';

export class AdjustStockUseCase {
  constructor(
    private readonly repository: InventoryRepositoryPort,
    private readonly cacheInvalidator?: CatalogCacheInvalidatorPort,
  ) {}

  async execute(variantId: string, rawInput: unknown): Promise<StockItem> {
    const parsed = adjustStockSchema.parse(rawInput);
    const result = await this.repository.adjustStock({
      variantId,
      type: parsed.type,
      quantityDelta: parsed.quantityDelta,
      reason: parsed.reason,
      lowStockThreshold: parsed.lowStockThreshold,
    });

    if (result.crossedAvailabilityVariantIds.length > 0 && this.cacheInvalidator) {
      await this.cacheInvalidator.invalidateCatalog();
    }

    return result.data;
  }
}
