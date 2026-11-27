import type { PrismaClient } from '@prisma/client';
import type { Order, OrderStatus } from '../domain/entities';
import { OrderError } from '../domain/errors';
import type {
  CreateOrderRepoInput,
  OrderRepositoryPort,
} from '../ports/order-repository.port';

export class PrismaOrderRepository implements OrderRepositoryPort {
  constructor(private readonly prisma: PrismaClient) {}

  async createOrderAtomically(input: CreateOrderRepoInput): Promise<Order> {
    return this.prisma.$transaction(async (tx) => {
      if (input.couponCode) {
        // Incremento atômico garantindo limite de usos
        const updatedCount = await tx.$executeRaw`
          UPDATE "Coupon"
          SET "usedCount" = "usedCount" + 1, "updatedAt" = NOW()
          WHERE "code" = ${input.couponCode}
            AND "isActive" = true
            AND ("maxUses" IS NULL OR "usedCount" < "maxUses")
        `;
        if (updatedCount === 0) {
          throw new OrderError(
            'CONFLICT',
            `Cupom ${input.couponCode} esgotado ou indisponível.`,
          );
        }
      }

      await tx.cart.update({
        where: { id: input.cartIdToConvert },
        data: { status: 'CONVERTED' },
      });

      return tx.order.create({
        data: {
          orderNumber: input.orderNumber,
          userId: input.userId,
          guestAccessToken: input.guestAccessToken,
          guestName: input.guestName,
          guestEmail: input.guestEmail,
          guestPhone: input.guestPhone,
          status: 'PENDING_PAYMENT',
          subtotalCents: input.subtotalCents,
          shippingCents: input.shippingCents,
          discountCents: input.discountCents,
          totalCents: input.totalCents,
          couponCode: input.couponCode,
          shippingProvider: input.shippingProvider,
          shippingService: input.shippingService,
          shippingDeliveryDays: input.shippingDeliveryDays,
          shippingRecipientName: input.shippingRecipientName,
          shippingPostalCode: input.shippingPostalCode,
          shippingStreet: input.shippingStreet,
          shippingNumber: input.shippingNumber,
          shippingComplement: input.shippingComplement,
          shippingNeighborhood: input.shippingNeighborhood,
          shippingCity: input.shippingCity,
          shippingState: input.shippingState,
          items: {
            create: input.items,
          },
        },
        include: { items: true },
      });
    });
  }

  async findByOrderNumber(orderNumber: string): Promise<Order | null> {
    return this.prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true },
    });
  }

  async listByUserId(userId: string): Promise<Order[]> {
    return this.prisma.order.findMany({
      where: { userId },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(
    orderNumber: string,
    toStatus: OrderStatus,
    trackingCode?: string | null,
  ): Promise<Order> {
    return this.prisma.order.update({
      where: { orderNumber },
      data: {
        status: toStatus,
        ...(trackingCode !== undefined ? { trackingCode } : {}),
      },
      include: { items: true },
    });
  }

  async linkOrderToUser(orderNumber: string, userId: string): Promise<Order> {
    return this.prisma.order.update({
      where: { orderNumber },
      data: { userId },
      include: { items: true },
    });
  }
}
