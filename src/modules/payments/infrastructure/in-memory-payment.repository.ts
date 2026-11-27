import type {
  PaymentMethod,
  PaymentStatus,
  PaymentTransaction,
} from '../domain/entities';
import { PaymentError } from '../domain/errors';
import type {
  CreatePaymentTransactionInput,
  PaymentRepositoryPort,
} from '../ports/payment-repository.port';

export class InMemoryPaymentRepository implements PaymentRepositoryPort {
  private transactions: PaymentTransaction[] = [];
  private webhookEvents = new Set<string>();
  private seq = 1;

  async listByOrderId(orderId: string): Promise<PaymentTransaction[]> {
    return this.transactions
      .filter((t) => t.orderId === orderId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((t) => ({ ...t }));
  }

  async findPendingByOrderAndMethod(
    orderId: string,
    method: PaymentMethod,
  ): Promise<PaymentTransaction | null> {
    const found = this.transactions.find(
      (t) => t.orderId === orderId && t.method === method && t.status === 'PENDING',
    );
    return found ? { ...found } : null;
  }

  async findByExternalPaymentId(externalPaymentId: string): Promise<PaymentTransaction | null> {
    const found = this.transactions.find((t) => t.externalPaymentId === externalPaymentId);
    return found ? { ...found } : null;
  }

  async createTransaction(input: CreatePaymentTransactionInput): Promise<PaymentTransaction> {
    const now = new Date();
    const tx: PaymentTransaction = {
      id: `pay_${this.seq++}`,
      orderId: input.orderId,
      provider: input.provider,
      method: input.method,
      externalPaymentId: input.externalPaymentId,
      status: 'PENDING',
      amountCents: input.amountCents,
      pixCopyPaste: input.pixCopyPaste,
      pixQrCodeBase64: input.pixQrCodeBase64,
      checkoutUrl: input.checkoutUrl,
      rawPayload: input.rawPayload,
      createdAt: now,
      updatedAt: now,
    };
    this.transactions.push(tx);
    return { ...tx };
  }

  async updateTransactionStatus(
    id: string,
    status: PaymentStatus,
  ): Promise<PaymentTransaction> {
    const tx = this.transactions.find((t) => t.id === id);
    if (!tx) throw new PaymentError('NOT_FOUND', `Transação não encontrada: ${id}`);
    tx.status = status;
    tx.updatedAt = new Date();
    return { ...tx };
  }

  async recordWebhookEventIfNew(input: {
    provider: string;
    externalEventId: string;
    eventType: string;
  }): Promise<boolean> {
    const key = `${input.provider}:${input.externalEventId}`;
    if (this.webhookEvents.has(key)) return false;
    this.webhookEvents.add(key);
    return true;
  }
}
