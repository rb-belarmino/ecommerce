import type { PaymentTransaction } from '../domain/entities';
import { PaymentError } from '../domain/errors';
import { createPaymentSchema } from '../domain/validators';
import type { PaymentGatewayPort } from '../ports/payment-gateway.port';
import type { PaymentOrderPort } from '../ports/payment-order.port';
import type { PaymentRepositoryPort } from '../ports/payment-repository.port';

export class CreatePaymentUseCase {
  constructor(
    private readonly repository: PaymentRepositoryPort,
    private readonly gateway: PaymentGatewayPort,
    private readonly orderPort: PaymentOrderPort,
    private readonly appUrl: string,
  ) {}

  async execute(
    rawInput: unknown,
    viewer: {
      userId?: string | null;
      role?: 'CUSTOMER' | 'ADMIN' | null;
      cookieGuestToken?: string | null;
    },
  ): Promise<PaymentTransaction> {
    const parsed = createPaymentSchema.parse(rawInput);
    const order = await this.orderPort.findAuthorizedOrder(parsed.orderNumber, {
      userId: viewer.userId,
      role: viewer.role,
      guestToken: parsed.token ?? viewer.cookieGuestToken,
    });

    if (order.status !== 'PENDING_PAYMENT') {
      throw new PaymentError(
        'CONFLICT',
        `Pedido ${order.orderNumber} não está aguardando pagamento (status: ${order.status}).`,
      );
    }

    // Reaproveita transação PENDING do mesmo método se já existir
    const existing = await this.repository.findPendingByOrderAndMethod(
      order.id,
      parsed.method,
    );
    if (existing) {
      return existing;
    }

    const gatewayResult = await this.gateway.createPayment({
      orderNumber: order.orderNumber,
      amountCents: order.totalCents,
      payerEmail: order.guestEmail,
      payerName: order.guestName,
      method: parsed.method,
      appUrl: this.appUrl,
    });

    return this.repository.createTransaction({
      orderId: order.id,
      provider: gatewayResult.provider,
      method: parsed.method,
      externalPaymentId: gatewayResult.externalPaymentId,
      amountCents: order.totalCents,
      pixCopyPaste: gatewayResult.pixCopyPaste,
      pixQrCodeBase64: gatewayResult.pixQrCodeBase64,
      checkoutUrl: gatewayResult.checkoutUrl,
      rawPayload: gatewayResult.rawPayload,
    });
  }
}
