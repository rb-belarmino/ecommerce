import { describe, expect, it, vi } from 'vitest';
import type { Order, OrderStatus } from '@/modules/orders/domain/entities';
import { CreatePaymentUseCase } from '@/modules/payments/application/create-payment.use-case';
import { HandlePaymentWebhookUseCase } from '@/modules/payments/application/handle-payment-webhook.use-case';
import { InMemoryPaymentRepository } from '@/modules/payments/infrastructure/in-memory-payment.repository';
import {
  MercadoPagoAdapter,
  signMercadoPagoWebhook,
} from '@/modules/payments/infrastructure/mercado-pago.adapter';
import type { PaymentOrderPort } from '@/modules/payments/ports/payment-order.port';

describe('Payments & Mercado Pago Webhooks (Spec 007)', () => {
  function setup(initialStatus: OrderStatus = 'PENDING_PAYMENT') {
    const repo = new InMemoryPaymentRepository();
    const secret = 'test-webhook-secret';
    const gateway = new MercadoPagoAdapter(undefined, secret);

    const order: Order = {
      id: 'ord_1',
      orderNumber: 'PED-20261126-ABCD',
      userId: null,
      guestAccessToken: 'guest_tok',
      guestName: 'Ana',
      guestEmail: 'ana@example.com',
      guestPhone: null,
      status: initialStatus,
      subtotalCents: 10000,
      shippingCents: 1500,
      discountCents: 0,
      totalCents: 11500,
      couponCode: null,
      shippingProvider: 'MELHOR_ENVIO',
      shippingService: 'PAC',
      shippingDeliveryDays: 5,
      trackingCode: null,
      shippingRecipientName: 'Ana',
      shippingPostalCode: '01001000',
      shippingStreet: 'Rua A',
      shippingNumber: '10',
      shippingComplement: null,
      shippingNeighborhood: 'Centro',
      shippingCity: 'São Paulo',
      shippingState: 'SP',
      items: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const transitionOrderStatus = vi.fn(async (_num: string, toStatus: OrderStatus) => {
      order.status = toStatus;
      return order;
    });

    const orderPort: PaymentOrderPort = {
      async findAuthorizedOrder() {
        return order;
      },
      async findOrderById() {
        return order;
      },
      transitionOrderStatus,
    };

    return { repo, gateway, orderPort, order, secret, transitionOrderStatus };
  }

  it('gera Pix com QR Code base64, reaproveita PENDING e permite trocar para CHECKOUT_PRO', async () => {
    const { repo, gateway, orderPort, order } = setup();
    const createPayment = new CreatePaymentUseCase(
      repo,
      gateway,
      orderPort,
      'http://localhost:3000',
    );

    const pix1 = await createPayment.execute(
      { orderNumber: order.orderNumber, method: 'PIX' },
      { cookieGuestToken: 'guest_tok' },
    );
    expect(pix1.pixCopyPaste).toContain(order.orderNumber);
    expect(pix1.pixQrCodeBase64).toMatch(/^data:image\/png;base64,/);

    // Reaproveita transação PENDING do mesmo método
    const pix2 = await createPayment.execute(
      { orderNumber: order.orderNumber, method: 'PIX' },
      { cookieGuestToken: 'guest_tok' },
    );
    expect(pix2.id).toBe(pix1.id);

    // Permite trocar para CHECKOUT_PRO (Cartão / Boleto)
    const pro = await createPayment.execute(
      { orderNumber: order.orderNumber, method: 'CHECKOUT_PRO' },
      { cookieGuestToken: 'guest_tok' },
    );
    expect(pro.checkoutUrl).toContain(order.orderNumber);
    expect(pro.id).not.toBe(pix1.id);
  });

  it('bloqueia webhook com assinatura inválida e processa webhook válido com idempotência', async () => {
    const { repo, gateway, orderPort, order, secret, transitionOrderStatus } = setup();
    const createPayment = new CreatePaymentUseCase(
      repo,
      gateway,
      orderPort,
      'http://localhost:3000',
    );
    const webhook = new HandlePaymentWebhookUseCase(repo, gateway, orderPort);

    const tx = await createPayment.execute(
      { orderNumber: order.orderNumber, method: 'PIX' },
      { cookieGuestToken: 'guest_tok' },
    );

    const rawBody = JSON.stringify({
      id: 'evt_100',
      action: 'payment.updated',
      status: 'approved',
      data: { id: tx.externalPaymentId },
      external_reference: order.orderNumber,
    });

    // Assinatura inválida -> 401
    await expect(
      webhook.execute({
        headers: { 'x-signature': 'ts=1,v1=invalid', 'x-request-id': 'req_1' },
        rawBody,
      }),
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED' });

    // Assinatura válida -> aprova pedido e transação
    const ts = '1700000000';
    const sig = signMercadoPagoWebhook(secret, tx.externalPaymentId, 'req_1', ts);
    const res1 = await webhook.execute({
      headers: { 'x-signature': sig, 'x-request-id': 'req_1' },
      rawBody,
    });
    expect(res1).toEqual({ received: true, duplicate: false });
    expect(transitionOrderStatus).toHaveBeenCalledTimes(1);
    expect(transitionOrderStatus).toHaveBeenCalledWith(order.orderNumber, 'PAID');

    // Reenvio idêntico -> ignorado sem chamar transitionOrderStatus novamente
    const res2 = await webhook.execute({
      headers: { 'x-signature': sig, 'x-request-id': 'req_1' },
      rawBody,
    });
    expect(res2).toEqual({ received: true, duplicate: true });
    expect(transitionOrderStatus).toHaveBeenCalledTimes(1);
  });
});
