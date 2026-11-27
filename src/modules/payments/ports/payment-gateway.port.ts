import type {
  NormalizedWebhookEvent,
  PaymentMethod,
} from '../domain/entities';

export interface CreateGatewayPaymentInput {
  orderNumber: string;
  amountCents: number;
  payerEmail: string;
  payerName: string;
  method: PaymentMethod;
  appUrl: string;
}

export interface CreateGatewayPaymentResult {
  provider: string;
  externalPaymentId: string;
  pixCopyPaste: string | null;
  pixQrCodeBase64: string | null;
  checkoutUrl: string | null;
  rawPayload: string | null;
}

export interface PaymentGatewayPort {
  readonly providerName: string;
  createPayment(input: CreateGatewayPaymentInput): Promise<CreateGatewayPaymentResult>;
  parseAndVerifyWebhook(input: {
    headers: Record<string, string | null>;
    rawBody: string;
  }): Promise<NormalizedWebhookEvent>;
}
