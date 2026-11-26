import { prisma } from '@/shared/infrastructure/prisma';
import { PrismaCouponRepository } from './prisma-coupon.repository';

export function createCouponsDeps() {
  return {
    repository: new PrismaCouponRepository(prisma),
  };
}
