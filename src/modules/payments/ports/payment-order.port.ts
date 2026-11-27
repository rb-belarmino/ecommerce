import type { Order, OrderStatus } from '@/modules/orders/domain/entities';

export interface PaymentOrderPort {
  findAuthorizedOrder(
    orderNumber: string,
    viewer: {
      userId?: string | null;
      role?: 'CUSTOMER' | 'ADMIN' | null;
      guestToken?: string | null;
    },
  ): Promise<Order>;
  findOrderById(orderId: string): Promise<Order | null>;
  transitionOrderStatus(orderNumber: string, toStatus: OrderStatus): Promise<Order>;
}
