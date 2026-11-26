import type { StockItem, StockMovement } from '../domain/entities';
import type { InventoryRepositoryPort } from '../ports/inventory-repository.port';

export class GetStockByVariantUseCase {
  constructor(private readonly repository: InventoryRepositoryPort) {}

  async execute(variantId: string): Promise<{
    stock: StockItem;
    movements: StockMovement[];
  }> {
    return this.repository.getStockByVariantId(variantId);
  }
}
