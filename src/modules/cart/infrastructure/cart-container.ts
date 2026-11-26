import { PrismaInventoryRepository } from '@/modules/inventory/infrastructure/prisma-inventory.repository';
import { prisma } from '@/shared/infrastructure/prisma';
import { PrismaCartVariantLookupAdapter } from './prisma-cart-variant-lookup.adapter';
import { PrismaCartRepository } from './prisma-cart.repository';

export function createCartDeps() {
  const inventoryRepository = new PrismaInventoryRepository(prisma);
  return {
    repository: new PrismaCartRepository(prisma),
    variantLookup: new PrismaCartVariantLookupAdapter(prisma, inventoryRepository),
  };
}
