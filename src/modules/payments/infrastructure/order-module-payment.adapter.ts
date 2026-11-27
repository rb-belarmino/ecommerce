import type { Order, OrderStatus } from '@/modules/orders/domain/entities';
import { GetOrderUseCase } from '@/modules/orders/application/get-order.use-case';
import { TransitionOrderStatusUseCase } from '@/modules/orders/application/transition-order-status.use-case';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';
import { prisma } from '@/shared/infrastructure/prisma';
import type { PaymentOrderPort } from '../ports/payment-order.port';

export class OrderModulePaymentAdapter implements PaymentOrderPort {
  async findAuthorizedOrder(
    orderNumber: string,
    viewer: {
      userId?: string | null;
      role?: 'CUSTOMER' | 'ADMIN' | null;
      guestToken?: string | null;
    },
  ): Promise<Order> {
    const { repository } = createOrdersDeps();
    return new GetOrderUseCase(repository).execute(orderNumber, viewer);
  }

  async findOrderById(orderId: string): Promise<Order | null> {
    return prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
  }

  async transitionOrderStatus(orderNumber: string, toStatus: OrderStatus): Promise<Order> {
    const { repository, stockPort } = createOrdersDeps();
    return new TransitionOrderStatusUseCase(repository, stockPort).execute(orderNumber, {
      toStatus,
    });
  }
}
