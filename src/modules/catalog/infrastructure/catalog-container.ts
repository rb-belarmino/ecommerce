import { prisma } from '@/shared/infrastructure/prisma';
import { ActiveStatusAvailabilityAdapter } from './active-status-availability.adapter';
import { PrismaCatalogRepository } from './prisma-catalog.repository';

export function createCatalogDeps() {
  return {
    repository: new PrismaCatalogRepository(prisma),
    availability: new ActiveStatusAvailabilityAdapter(),
  };
}
