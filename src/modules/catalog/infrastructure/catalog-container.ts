import { InventoryAvailabilityAdapter } from '@/modules/inventory/infrastructure/inventory-availability.adapter';
import { PrismaInventoryRepository } from '@/modules/inventory/infrastructure/prisma-inventory.repository';
import { prisma } from '@/shared/infrastructure/prisma';
import { PrismaCatalogRepository } from './prisma-catalog.repository';

export function createCatalogDeps() {
  const inventoryRepository = new PrismaInventoryRepository(prisma);
  return {
    repository: new PrismaCatalogRepository(prisma),
    availability: new InventoryAvailabilityAdapter(inventoryRepository),
  };
}
