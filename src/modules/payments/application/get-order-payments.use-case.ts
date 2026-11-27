import type { PaymentTransaction } from '../domain/entities';
import type { PaymentRepositoryPort } from '../ports/payment-repository.port';

export class GetOrderPaymentsUseCase {
  constructor(private readonly repository: PaymentRepositoryPort) {}

  async execute(orderId: string): Promise<PaymentTransaction[]> {
    return this.repository.listByOrderId(orderId);
  }
}
