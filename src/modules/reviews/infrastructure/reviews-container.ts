import { prisma } from '@/shared/infrastructure/prisma';
import { OrderModuleVerifiedPurchaseAdapter } from './order-verified-purchase.adapter';
import { PrismaReviewRepository } from './prisma-review.repository';

export function createReviewsDeps() {
  const adapter = new OrderModuleVerifiedPurchaseAdapter(prisma);
  return {
    repository: new PrismaReviewRepository(prisma),
    verifiedPurchase: adapter,
    productLookup: adapter,
    userLookup: adapter,
  };
}
