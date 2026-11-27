import { prisma } from '@/shared/infrastructure/prisma';
import {
  ModuleOrderAccountAdapter,
  ModuleOrderCartAdapter,
  ModuleOrderCouponAdapter,
  ModuleOrderShippingAdapter,
  ModuleOrderStockAdapter,
} from './order-integrations.adapter';
import { PrismaOrderRepository } from './prisma-order.repository';

export function createOrdersDeps() {
  return {
    repository: new PrismaOrderRepository(prisma),
    cartPort: new ModuleOrderCartAdapter(),
    stockPort: new ModuleOrderStockAdapter(),
    shippingPort: new ModuleOrderShippingAdapter(),
    couponPort: new ModuleOrderCouponAdapter(),
    accountPort: new ModuleOrderAccountAdapter(),
  };
}
