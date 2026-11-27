import type { Order } from '../domain/entities';
import type { OrderRepositoryPort } from '../ports/order-repository.port';

export class ListCustomerOrdersUseCase {
  constructor(private readonly repository: OrderRepositoryPort) {}

  async execute(userId: string): Promise<Order[]> {
    return this.repository.listByUserId(userId);
  }
}
