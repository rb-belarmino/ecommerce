import type { PrismaClient } from '@prisma/client';
import type { AdminDashboardSummary, OrdersCountByStatus } from '../domain/entities';
import type { AdminDashboardPort } from '../ports/admin-dashboard.port';

const PAID_STATUSES = ['PAID', 'PREPARING', 'SHIPPED', 'DELIVERED'] as const;

export class PrismaAdminDashboardAdapter implements AdminDashboardPort {
  constructor(private readonly prisma: PrismaClient) {}

  async getSummary(lowStockThreshold: number): Promise<AdminDashboardSummary> {
    const [groupedOrders, revenueAgg, stockItems] = await Promise.all([
      this.prisma.order.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.order.aggregate({
        where: { status: { in: [...PAID_STATUSES] } },
        _sum: { totalCents: true },
      }),
      this.prisma.stockItem.findMany({
        where: {
          variant: { isActive: true, product: { status: { not: 'ARCHIVED' } } },
        },
        include: {
          variant: {
            include: {
              product: { select: { id: true, title: true } },
            },
          },
        },
      }),
    ]);

    const ordersByStatus: OrdersCountByStatus = {
      PENDING_PAYMENT: 0,
      PAID: 0,
      PREPARING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
      REFUNDED: 0,
    };

    for (const row of groupedOrders) {
      ordersByStatus[row.status] = row._count._all;
    }

    const lowStockVariants = stockItems
      .map((item) => ({
        variantId: item.variantId,
        sku: item.variant.sku,
        productId: item.variant.product.id,
        productTitle: item.variant.product.title,
        availableQuantity: Math.max(0, item.onHand - item.reserved),
        reservedQuantity: item.reserved,
      }))
      .filter((v) => v.availableQuantity <= lowStockThreshold)
      .sort((a, b) => a.availableQuantity - b.availableQuantity)
      .slice(0, 25);

    return {
      ordersByStatus,
      paidRevenueCents: revenueAgg._sum?.totalCents ?? 0,
      lowStockThreshold,
      lowStockVariants,
    };
  }
}
