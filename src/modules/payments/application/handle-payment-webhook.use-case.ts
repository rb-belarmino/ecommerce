import type { OrderStatus } from '@/modules/orders/domain/entities';
import type { PaymentStatus } from '../domain/entities';
import type { PaymentGatewayPort } from '../ports/payment-gateway.port';
import type { PaymentOrderPort } from '../ports/payment-order.port';
import type { PaymentRepositoryPort } from '../ports/payment-repository.port';

export class HandlePaymentWebhookUseCase {
  constructor(
    private readonly repository: PaymentRepositoryPort,
    private readonly gateway: PaymentGatewayPort,
    private readonly orderPort: PaymentOrderPort,
  ) {}

  async execute(input: {
    headers: Record<string, string | null>;
    rawBody: string;
  }): Promise<{ received: true; duplicate: boolean }> {
    const event = await this.gateway.parseAndVerifyWebhook(input);

    const isNew = await this.repository.recordWebhookEventIfNew({
      provider: event.provider,
      externalEventId: event.externalEventId,
      eventType: event.eventType,
    });

    if (!isNew) {
      return { received: true, duplicate: true };
    }

    const tx = await this.repository.findByExternalPaymentId(event.externalPaymentId);
    let targetOrderNumber = event.orderNumber ?? null;

    if (tx) {
      const txStatusMap: Record<typeof event.eventType, PaymentStatus> = {
        'payment.approved': 'APPROVED',
        'payment.rejected': 'REJECTED',
        'payment.cancelled': 'CANCELLED',
        'payment.refunded': 'REFUNDED',
      };
      await this.repository.updateTransactionStatus(tx.id, txStatusMap[event.eventType]);

      if (!targetOrderNumber) {
        const order = await this.orderPort.findOrderById(tx.orderId);
        targetOrderNumber = order?.orderNumber ?? null;
      }
    }

    if (targetOrderNumber) {
      const orderStatusMap: Record<typeof event.eventType, OrderStatus | null> = {
        'payment.approved': 'PAID',
        'payment.rejected': null,
        'payment.cancelled': 'CANCELLED',
        'payment.refunded': 'REFUNDED',
      };
      const targetStatus = orderStatusMap[event.eventType];
      if (targetStatus) {
        await this.orderPort.transitionOrderStatus(targetOrderNumber, targetStatus);
      }
    }

    return { received: true, duplicate: false };
  }
}
