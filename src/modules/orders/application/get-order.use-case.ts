import type { Order } from '../domain/entities';
import { OrderError } from '../domain/errors';
import type { OrderRepositoryPort } from '../ports/order-repository.port';

export class GetOrderUseCase {
  constructor(private readonly repository: OrderRepositoryPort) {}

  async execute(
    orderNumber: string,
    viewer: {
      userId?: string | null;
      role?: 'CUSTOMER' | 'ADMIN' | null;
      guestToken?: string | null;
    },
  ): Promise<Order> {
    const order = await this.repository.findByOrderNumber(orderNumber);
    if (!order) {
      throw new OrderError('NOT_FOUND', `Pedido não encontrado: ${orderNumber}`);
    }

    const isAdmin = viewer.role === 'ADMIN';
    const isOwner = Boolean(viewer.userId && order.userId === viewer.userId);
    const hasGuestToken = Boolean(
      viewer.guestToken && viewer.guestToken === order.guestAccessToken,
    );

    if (!isAdmin && !isOwner && !hasGuestToken) {
      throw new OrderError('FORBIDDEN', 'Você não tem permissão para visualizar este pedido.');
    }

    return order;
  }
}
