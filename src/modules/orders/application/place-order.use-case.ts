import crypto from 'node:crypto';
import type { Order } from '../domain/entities';
import { OrderError } from '../domain/errors';
import { placeOrderSchema } from '../domain/validators';
import type {
  OrderAccountPort,
  OrderCartPort,
  OrderCouponPort,
  OrderShippingPort,
  OrderStockPort,
} from '../ports/order-integrations.port';
import type { OrderRepositoryPort } from '../ports/order-repository.port';

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PED-${datePart}-${randPart}`;
}

export class PlaceOrderUseCase {
  constructor(
    private readonly repository: OrderRepositoryPort,
    private readonly cartPort: OrderCartPort,
    private readonly stockPort: OrderStockPort,
    private readonly shippingPort: OrderShippingPort,
    private readonly couponPort: OrderCouponPort,
    private readonly accountPort: OrderAccountPort,
  ) {}

  async execute(
    owner: { customerId?: string | null; sessionToken?: string | null },
    rawInput: unknown,
  ): Promise<Order> {
    const parsed = placeOrderSchema.parse(rawInput);

    const cart = await this.cartPort.getActiveCart(owner);
    if (!cart.id || cart.items.length === 0) {
      throw new OrderError('VALIDATION_ERROR', 'Seu carrinho está vazio.');
    }
    if (!cart.canCheckout || cart.hasUnavailableItems) {
      throw new OrderError(
        'VALIDATION_ERROR',
        'Ajuste ou remova itens indisponíveis do carrinho antes de finalizar.',
      );
    }

    // Resolve endereço de entrega (salvo ou preenchido)
    let shippingAddress = parsed.address ?? null;
    if (parsed.addressId) {
      if (!owner.customerId) {
        throw new OrderError('UNAUTHORIZED', 'Autenticação necessária para usar endereço salvo.');
      }
      const saved = await this.accountPort.findAddressForUser(
        parsed.addressId,
        owner.customerId,
      );
      if (!saved) {
        throw new OrderError('NOT_FOUND', 'Endereço de entrega não encontrado.');
      }
      shippingAddress = {
        recipientName: saved.recipientName,
        postalCode: saved.postalCode,
        street: saved.street,
        number: saved.number,
        complement: saved.complement,
        neighborhood: saved.neighborhood,
        city: saved.city,
        state: saved.state,
      };
    }

    if (!shippingAddress) {
      throw new OrderError('VALIDATION_ERROR', 'Endereço de entrega obrigatório.');
    }

    // Recalcula frete no servidor
    const quotes = await this.shippingPort.quoteForItems(
      shippingAddress.postalCode,
      cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
    );
    const chosenQuote = quotes.find(
      (q) =>
        q.provider === parsed.shipping.provider &&
        q.serviceCode === parsed.shipping.serviceCode,
    );
    if (!chosenQuote) {
      throw new OrderError(
        'VALIDATION_ERROR',
        'Modalidade de frete selecionada não é válida para este CEP.',
      );
    }

    // Recalcula cupom no servidor
    let discountCents = 0;
    let couponCode: string | null = null;
    if (parsed.couponCode) {
      const couponResult = await this.couponPort.validateCoupon(
        parsed.couponCode,
        cart.subtotalCents,
      );
      discountCents = couponResult.discountCents;
      couponCode = couponResult.code;
    }

    const totalCents = Math.max(0, cart.subtotalCents + chosenQuote.priceCents - discountCents);
    const orderNumber = generateOrderNumber();
    const guestAccessToken = crypto.randomBytes(24).toString('hex');

    // Reserva atômica de estoque
    await this.stockPort.reserve(
      orderNumber,
      cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
    );

    try {
      return await this.repository.createOrderAtomically({
        orderNumber,
        userId: owner.customerId ?? null,
        guestAccessToken,
        guestName: parsed.contact.name,
        guestEmail: parsed.contact.email,
        guestPhone: parsed.contact.phone ?? null,
        subtotalCents: cart.subtotalCents,
        shippingCents: chosenQuote.priceCents,
        discountCents,
        totalCents,
        couponCode,
        shippingProvider: chosenQuote.provider,
        shippingService: chosenQuote.serviceName,
        shippingDeliveryDays: chosenQuote.deliveryDays,
        shippingRecipientName: shippingAddress.recipientName,
        shippingPostalCode: shippingAddress.postalCode,
        shippingStreet: shippingAddress.street,
        shippingNumber: shippingAddress.number,
        shippingComplement: shippingAddress.complement ?? null,
        shippingNeighborhood: shippingAddress.neighborhood,
        shippingCity: shippingAddress.city,
        shippingState: shippingAddress.state,
        items: cart.items.map((i) => ({
          variantId: i.variantId,
          sku: i.sku,
          productTitle: i.productTitle,
          attributesSummary: i.attributesSummary,
          unitPriceCents: i.unitPriceCents,
          quantity: i.quantity,
          lineTotalCents: i.lineTotalCents,
        })),
        cartIdToConvert: cart.id,
      });
    } catch (error) {
      // Compensação: libera a reserva de estoque se a criação do pedido falhar
      await this.stockPort.release(orderNumber).catch(() => {});
      throw error;
    }
  }
}
