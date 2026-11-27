import type { OrderStatus } from '@/modules/orders/domain/entities';

export interface LowStockVariantAlert {
  variantId: string;
  sku: string;
  productId: string;
  productTitle: string;
  availableQuantity: number;
  reservedQuantity: number;
}

export type OrdersCountByStatus = Record<OrderStatus, number>;

export interface AdminDashboardSummary {
  ordersByStatus: OrdersCountByStatus;
  paidRevenueCents: number;
  lowStockThreshold: number;
  lowStockVariants: LowStockVariantAlert[];
}
