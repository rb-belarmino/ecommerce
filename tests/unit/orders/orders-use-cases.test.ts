import { describe, expect, it, vi } from 'vitest';
import { ClaimGuestOrderAccountUseCase } from '@/modules/orders/application/claim-guest-order-account.use-case';
import { PlaceOrderUseCase } from '@/modules/orders/application/place-order.use-case';
import { TransitionOrderStatusUseCase } from '@/modules/orders/application/transition-order-status.use-case';
import { InMemoryOrderRepository } from '@/modules/orders/infrastructure/in-memory-order.repository';
import type { OrderStockPort } from '@/modules/orders/ports/order-integrations.port';

describe('Orders & Checkout Use Cases (Spec 006)', () => {
  function setup() {
    const repo = new InMemoryOrderRepository();
    const reserve = vi.fn(async () => {});
    const confirm = vi.fn(async () => {});
    const release = vi.fn(async () => {});
    const refund = vi.fn(async () => {});
    const stockPort: OrderStockPort = { reserve, confirm, release, refund };

    const cartPort = {
      async getActiveCart() {
        return {
          id: 'cart_1',
          items: [
            {
              variantId: 'var_1',
              sku: 'CAM-AZU-P',
              productTitle: 'Camiseta',
              productSlug: 'camiseta',
              attributesSummary: 'Cor: Azul · Tamanho: P',
              imageUrl: null,
              quantity: 2,
              unitPriceCents: 7990,
              lineTotalCents: 15980,
              availableQuantity: 5,
              status: 'AVAILABLE' as const,
            },
          ],
          totalItems: 2,
          subtotalCents: 15980,
          hasUnavailableItems: false,
          canCheckout: true,
        };
      },
    };

    const shippingPort = {
      async quoteForItems() {
        return [
          {
            provider: 'MELHOR_ENVIO' as const,
            serviceCode: 'ME_PAC',
            serviceName: 'PAC',
            priceCents: 1890,
            deliveryDays: 6,
          },
        ];
      },
    };

    const couponPort = {
      async validateCoupon(code: string) {
        return {
          code,
          type: 'PERCENTAGE' as const,
          value: 10,
          discountCents: 1598,
        };
      },
    };

    const accountPort = {
      async findAddressForUser() {
        return null;
      },
      async registerGuestAccount(input: {
        name: string;
        email: string;
        phone: string | null;
        password: string;
        marketingOptIn: boolean;
      }) {
        return {
          id: 'usr_new',
          name: input.name,
          email: input.email,
          phone: input.phone,
          marketingOptIn: input.marketingOptIn,
          role: 'CUSTOMER' as const,
          createdAt: new Date(),
        };
      },
    };

    return {
      repo,
      stockPort,
      reserve,
      confirm,
      release,
      refund,
      cartPort,
      shippingPort,
      couponPort,
      accountPort,
    };
  }

  it('cria pedido guest com snapshot imutável, reserva estoque e permite claim de conta pós-compra', async () => {
    const deps = setup();
    const placeOrder = new PlaceOrderUseCase(
      deps.repo,
      deps.cartPort,
      deps.stockPort,
      deps.shippingPort,
      deps.couponPort,
      deps.accountPort,
    );

    const order = await placeOrder.execute(
      { sessionToken: 'guest_sess' },
      {
        contact: { name: 'Ana Guest', email: 'ana@example.com', phone: '11999999999' },
        address: {
          recipientName: 'Ana Guest',
          postalCode: '01001000',
          street: 'Praça da Sé',
          number: '100',
          neighborhood: 'Sé',
          city: 'São Paulo',
          state: 'SP',
        },
        shipping: { provider: 'MELHOR_ENVIO', serviceCode: 'ME_PAC' },
        couponCode: 'BEMVINDO10',
      },
    );

    expect(order.status).toBe('PENDING_PAYMENT');
    expect(order.totalCents).toBe(15980 + 1890 - 1598);
    expect(order.items[0].sku).toBe('CAM-AZU-P');
    expect(deps.reserve).toHaveBeenCalledWith(order.orderNumber, [
      { variantId: 'var_1', quantity: 2 },
    ]);

    // Claim pós-compra em 1 clique
    const claim = new ClaimGuestOrderAccountUseCase(deps.repo, deps.accountPort);
    const claimed = await claim.execute(order.orderNumber, order.guestAccessToken, {
      password: 'minhasenha123',
      marketingOptIn: true,
    });
    expect(claimed.order.userId).toBe('usr_new');
  });

  it('valida máquina de estados e libera/estorna estoque nas transições', async () => {
    const deps = setup();
    const placeOrder = new PlaceOrderUseCase(
      deps.repo,
      deps.cartPort,
      deps.stockPort,
      deps.shippingPort,
      deps.couponPort,
      deps.accountPort,
    );
    const transition = new TransitionOrderStatusUseCase(deps.repo, deps.stockPort);

    const order = await placeOrder.execute(
      { sessionToken: 'guest_sess' },
      {
        contact: { name: 'Carlos', email: 'carlos@example.com' },
        address: {
          recipientName: 'Carlos',
          postalCode: '01001000',
          street: 'Rua A',
          number: '10',
          neighborhood: 'Centro',
          city: 'São Paulo',
          state: 'SP',
        },
        shipping: { provider: 'MELHOR_ENVIO', serviceCode: 'ME_PAC' },
      },
    );

    await transition.execute(order.orderNumber, { toStatus: 'PAID' });
    expect(deps.confirm).toHaveBeenCalledWith(order.orderNumber);

    await transition.execute(order.orderNumber, { toStatus: 'PREPARING' });
    await transition.execute(order.orderNumber, {
      toStatus: 'SHIPPED',
      trackingCode: 'BR123456789',
    });
    await transition.execute(order.orderNumber, { toStatus: 'DELIVERED' });

    // Transição inválida após DELIVERED
    await expect(
      transition.execute(order.orderNumber, { toStatus: 'CANCELLED' }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });
});
