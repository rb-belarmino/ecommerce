import { prisma } from '@/shared/infrastructure/prisma';
import { NextCacheInvalidatorAdapter } from './next-cache-invalidator.adapter';
import { PrismaInventoryRepository } from './prisma-inventory.repository';

export function createInventoryDeps() {
  return {
    repository: new PrismaInventoryRepository(prisma),
    cacheInvalidator: new NextCacheInvalidatorAdapter(),
  };
}
