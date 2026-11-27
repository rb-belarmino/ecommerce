import type { CustomerUser } from '@/modules/customers/domain/entities';
import type { Order } from '../domain/entities';
import { OrderError } from '../domain/errors';
import { claimGuestOrderSchema } from '../domain/validators';
import type { OrderAccountPort } from '../ports/order-integrations.port';
import type { OrderRepositoryPort } from '../ports/order-repository.port';

export class ClaimGuestOrderAccountUseCase {
  constructor(
    private readonly repository: OrderRepositoryPort,
    private readonly accountPort: OrderAccountPort,
  ) {}

  async execute(
    orderNumber: string,
    guestToken: string | null,
    rawInput: unknown,
  ): Promise<{ order: Order; user: CustomerUser }> {
    const parsed = claimGuestOrderSchema.parse(rawInput);
    const order = await this.repository.findByOrderNumber(orderNumber);

    if (!order) {
      throw new OrderError('NOT_FOUND', `Pedido não encontrado: ${orderNumber}`);
    }
    if (!guestToken || guestToken !== order.guestAccessToken) {
      throw new OrderError('FORBIDDEN', 'Token de acesso ao pedido inválido.');
    }
    if (order.userId) {
      throw new OrderError('CONFLICT', 'Este pedido já está vinculado a uma conta.');
    }

    const user = await this.accountPort.registerGuestAccount({
      name: order.guestName,
      email: order.guestEmail,
      phone: order.guestPhone,
      password: parsed.password,
      marketingOptIn: parsed.marketingOptIn,
    });

    const updatedOrder = await this.repository.linkOrderToUser(order.orderNumber, user.id);
    return { order: updatedOrder, user };
  }
}
