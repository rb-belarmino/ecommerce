import type {
  PaymentMethod,
  PaymentStatus,
  PaymentTransaction,
} from '../domain/entities';

export interface CreatePaymentTransactionInput {
  orderId: string;
  provider: string;
  method: PaymentMethod;
  externalPaymentId: string;
  amountCents: number;
  pixCopyPaste: string | null;
  pixQrCodeBase64: string | null;
  checkoutUrl: string | null;
  rawPayload: string | null;
}

export interface PaymentRepositoryPort {
  listByOrderId(orderId: string): Promise<PaymentTransaction[]>;
  findPendingByOrderAndMethod(
    orderId: string,
    method: PaymentMethod,
  ): Promise<PaymentTransaction | null>;
  findByExternalPaymentId(externalPaymentId: string): Promise<PaymentTransaction | null>;
  createTransaction(input: CreatePaymentTransactionInput): Promise<PaymentTransaction>;
  updateTransactionStatus(
    id: string,
    status: PaymentStatus,
  ): Promise<PaymentTransaction>;
  recordWebhookEventIfNew(input: {
    provider: string;
    externalEventId: string;
    eventType: string;
  }): Promise<boolean>;
}
