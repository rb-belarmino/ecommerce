export type PaymentMethod = 'PIX' | 'CHECKOUT_PRO';

export type PaymentStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'REFUNDED';

export interface PaymentTransaction {
  id: string;
  orderId: string;
  provider: string;
  method: PaymentMethod;
  externalPaymentId: string;
  status: PaymentStatus;
  amountCents: number;
  pixCopyPaste: string | null;
  pixQrCodeBase64: string | null;
  checkoutUrl: string | null;
  rawPayload: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type NormalizedPaymentEventType =
  | 'payment.approved'
  | 'payment.rejected'
  | 'payment.cancelled'
  | 'payment.refunded';

export interface NormalizedWebhookEvent {
  provider: string;
  externalEventId: string;
  externalPaymentId: string;
  orderNumber?: string;
  eventType: NormalizedPaymentEventType;
}
