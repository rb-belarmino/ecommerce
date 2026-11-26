import type { ProductVariant } from '@/modules/catalog/domain/entities';
import type {
  VariantAvailabilityDetail,
  VariantAvailabilityPort,
} from '@/modules/catalog/ports/variant-availability.port';
import type { InventoryRepositoryPort } from '../ports/inventory-repository.port';

export class InventoryAvailabilityAdapter implements VariantAvailabilityPort {
  constructor(private readonly inventoryRepository: InventoryRepositoryPort) {}

  async isVariantAvailable(variant: ProductVariant): Promise<boolean> {
    if (!variant.isActive) return false;
    const { stock } = await this.inventoryRepository.getStockByVariantId(variant.id);
    return stock.available > 0;
  }

  async getAvailabilityDetails(
    variants: ProductVariant[],
  ): Promise<Record<string, VariantAvailabilityDetail>> {
    const activeVariants = variants.filter((v) => v.isActive);
    const stockMap = await this.inventoryRepository.getStockMapByVariantIds(
      activeVariants.map((v) => v.id),
    );

    const result: Record<string, VariantAvailabilityDetail> = {};
    for (const v of variants) {
      if (!v.isActive) {
        result[v.id] = { isAvailable: false, availableQuantity: 0, isLowStock: false };
        continue;
      }
      const stock = stockMap[v.id];
      const availableQuantity = stock?.available ?? 0;
      result[v.id] = {
        isAvailable: availableQuantity > 0,
        availableQuantity,
        isLowStock: stock?.isLowStock ?? false,
      };
    }
    return result;
  }
}
