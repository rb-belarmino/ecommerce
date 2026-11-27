import type { Order } from '../domain/entities';
import { OrderError } from '../domain/errors';
import {
  assertOrderTransition,
  getStockActionForTransition,
} from '../domain/order-state-machine';
import { transitionOrderStatusSchema } from '../domain/validators';
import type { OrderStockPort } from '../ports/order-integrations.port';
import type { OrderRepositoryPort } from '../ports/order-repository.port';

export class TransitionOrderStatusUseCase {
  constructor(
    private readonly repository: OrderRepositoryPort,
    private readonly stockPort: OrderStockPort,
  ) {}

  async execute(orderNumber: string, rawInput: unknown): Promise<Order> {
    const parsed = transitionOrderStatusSchema.parse(rawInput);
    const order = await this.repository.findByOrderNumber(orderNumber);
    if (!order) {
      throw new OrderError('NOT_FOUND', `Pedido não encontrado: ${orderNumber}`);
    }

    assertOrderTransition(order.status, parsed.toStatus);
    const stockAction = getStockActionForTransition(order.status, parsed.toStatus);

    if (stockAction === 'CONFIRM') {
      await this.stockPort.confirm(order.orderNumber);
    } else if (stockAction === 'RELEASE') {
      await this.stockPort.release(order.orderNumber);
    } else if (stockAction === 'REFUND') {
      await this.stockPort.refund(order.orderNumber, `Estorno do pedido ${order.orderNumber}`);
    }

    return this.repository.updateStatus(
      orderNumber,
      parsed.toStatus,
      parsed.trackingCode,
    );
  }
}
