import crypto from 'node:crypto';
import QRCode from 'qrcode';
import type {
  NormalizedPaymentEventType,
  NormalizedWebhookEvent,
} from '../domain/entities';
import { PaymentError } from '../domain/errors';
import type {
  CreateGatewayPaymentInput,
  CreateGatewayPaymentResult,
  PaymentGatewayPort,
} from '../ports/payment-gateway.port';

export function signMercadoPagoWebhook(
  secret: string,
  dataId: string,
  requestId: string,
  ts: string,
): string {
  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const v1 = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  return `ts=${ts},v1=${v1}`;
}

export class MercadoPagoAdapter implements PaymentGatewayPort {
  public readonly providerName = 'MERCADO_PAGO';

  constructor(
    private readonly accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN,
    private readonly webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET,
  ) {}

  async createPayment(input: CreateGatewayPaymentInput): Promise<CreateGatewayPaymentResult> {
    if (this.accessToken) {
      if (input.method === 'PIX') {
        const res = await fetch('https://api.mercadopago.com/v1/payments', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.accessToken}`,
            'X-Idempotency-Key': `${input.orderNumber}-PIX`,
          },
          body: JSON.stringify({
            transaction_amount: Number((input.amountCents / 100).toFixed(2)),
            description: `Pedido ${input.orderNumber}`,
            payment_method_id: 'pix',
            external_reference: input.orderNumber,
            notification_url: `${input.appUrl}/api/payments/webhooks/mercadopago`,
            payer: {
              email: input.payerEmail,
              first_name: input.payerName,
            },
          }),
        });

        if (!res.ok) {
          throw new PaymentError('GATEWAY_ERROR', `Mercado Pago Pix HTTP ${res.status}`);
        }

        const data = (await res.json()) as {
          id: number | string;
          point_of_interaction?: {
            transaction_data?: { qr_code?: string; qr_code_base64?: string };
          };
        };

        const pixCopyPaste = data.point_of_interaction?.transaction_data?.qr_code ?? null;
        const rawBase64 = data.point_of_interaction?.transaction_data?.qr_code_base64 ?? null;

        return {
          provider: this.providerName,
          externalPaymentId: String(data.id),
          pixCopyPaste,
          pixQrCodeBase64: rawBase64 ? `data:image/png;base64,${rawBase64}` : null,
          checkoutUrl: null,
          rawPayload: JSON.stringify(data),
        };
      }

      // Checkout Pro (Cartão de Crédito/Débito, Boleto, Saldo MP)
      const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.accessToken}`,
        },
        body: JSON.stringify({
          external_reference: input.orderNumber,
          notification_url: `${input.appUrl}/api/payments/webhooks/mercadopago`,
          back_urls: {
            success: `${input.appUrl}/orders/${input.orderNumber}`,
            failure: `${input.appUrl}/orders/${input.orderNumber}`,
            pending: `${input.appUrl}/orders/${input.orderNumber}`,
          },
          items: [
            {
              title: `Pedido ${input.orderNumber}`,
              quantity: 1,
              currency_id: 'BRL',
              unit_price: Number((input.amountCents / 100).toFixed(2)),
            },
          ],
          payer: { email: input.payerEmail, name: input.payerName },
        }),
      });

      if (!res.ok) {
        throw new PaymentError('GATEWAY_ERROR', `Mercado Pago Checkout Pro HTTP ${res.status}`);
      }

      const data = (await res.json()) as { id: string; init_point: string };
      return {
        provider: this.providerName,
        externalPaymentId: data.id,
        pixCopyPaste: null,
        pixQrCodeBase64: null,
        checkoutUrl: data.init_point,
        rawPayload: JSON.stringify(data),
      };
    }

    // Modo Sandbox local quando sem MERCADOPAGO_ACCESS_TOKEN
    const externalPaymentId = `mp_sandbox_${input.method.toLowerCase()}_${input.orderNumber}`;
    if (input.method === 'PIX') {
      const pixCopyPaste = `00020126580014BR.GOV.BCB.PIX0136${input.orderNumber}5204000053039865405${(
        input.amountCents / 100
      ).toFixed(2)}5802BR5913LOJA_VARIAVEL6009SAO_PAULO6304ABCD`;
      const pixQrCodeBase64 = await QRCode.toDataURL(pixCopyPaste, { width: 240, margin: 1 });

      return {
        provider: this.providerName,
        externalPaymentId,
        pixCopyPaste,
        pixQrCodeBase64,
        checkoutUrl: null,
        rawPayload: JSON.stringify({ sandbox: true, method: 'PIX' }),
      };
    }

    return {
      provider: this.providerName,
      externalPaymentId,
      pixCopyPaste: null,
      pixQrCodeBase64: null,
      checkoutUrl: `${input.appUrl}/orders/${input.orderNumber}?sandbox_checkout=${externalPaymentId}`,
      rawPayload: JSON.stringify({ sandbox: true, method: 'CHECKOUT_PRO' }),
    };
  }

  async parseAndVerifyWebhook(input: {
    headers: Record<string, string | null>;
    rawBody: string;
  }): Promise<NormalizedWebhookEvent> {
    let payload: {
      id?: string | number;
      action?: string;
      type?: string;
      data?: { id?: string | number };
      external_reference?: string;
      status?: string;
    };
    try {
      payload = JSON.parse(input.rawBody);
    } catch {
      throw new PaymentError('VALIDATION_ERROR', 'Payload JSON de webhook inválido.');
    }

    const dataId = String(payload.data?.id ?? '');
    if (!dataId) {
      throw new PaymentError('VALIDATION_ERROR', 'Webhook sem data.id.');
    }

    if (this.webhookSecret) {
      const sigHeader = input.headers['x-signature'];
      const requestId = input.headers['x-request-id'] ?? '';
      if (!sigHeader) {
        throw new PaymentError('UNAUTHORIZED', 'Assinatura x-signature ausente.');
      }

      const parts = Object.fromEntries(
        sigHeader.split(',').map((p) => {
          const [k, v] = p.trim().split('=');
          return [k, v];
        }),
      );
      const ts = parts.ts;
      const v1 = parts.v1;
      if (!ts || !v1) {
        throw new PaymentError('UNAUTHORIZED', 'Formato de assinatura inválido.');
      }

      const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
      const expected = crypto
        .createHmac('sha256', this.webhookSecret)
        .update(manifest)
        .digest('hex');

      const v1Buf = Buffer.from(v1);
      const expBuf = Buffer.from(expected);
      if (v1Buf.length !== expBuf.length || !crypto.timingSafeEqual(v1Buf, expBuf)) {
        throw new PaymentError('UNAUTHORIZED', 'Assinatura de webhook inválida.');
      }
    }

    const status = (payload.status ?? payload.action ?? 'approved').toLowerCase();
    let eventType: NormalizedPaymentEventType = 'payment.approved';
    if (status.includes('refund')) eventType = 'payment.refunded';
    else if (status.includes('cancel')) eventType = 'payment.cancelled';
    else if (status.includes('reject')) eventType = 'payment.rejected';

    return {
      provider: this.providerName,
      externalEventId: String(payload.id ?? `${dataId}:${eventType}`),
      externalPaymentId: dataId,
      orderNumber: payload.external_reference,
      eventType,
    };
  }
}
