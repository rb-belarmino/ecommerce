import type { PrismaClient } from '@prisma/client';
import type { StoredCart, StoredCartItem } from '../domain/entities';
import type { CartOwner, CartRepositoryPort } from '../ports/cart-repository.port';

function mapCart(row: {
  id: string;
  sessionToken: string | null;
  customerId: string | null;
  status: 'ACTIVE' | 'CONVERTED' | 'MERGED';
  items: Array<{ variantId: string; quantity: number }>;
}): StoredCart {
  return {
    id: row.id,
    sessionToken: row.sessionToken,
    customerId: row.customerId,
    status: row.status,
    items: row.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
  };
}

export class PrismaCartRepository implements CartRepositoryPort {
  constructor(private readonly prisma: PrismaClient) {}

  async findActiveCart(owner: CartOwner): Promise<StoredCart | null> {
    if (owner.customerId) {
      const row = await this.prisma.cart.findFirst({
        where: { customerId: owner.customerId, status: 'ACTIVE' },
        include: { items: { orderBy: { createdAt: 'asc' } } },
      });
      return row ? mapCart(row) : null;
    }

    if (owner.sessionToken) {
      const row = await this.prisma.cart.findFirst({
        where: { sessionToken: owner.sessionToken, status: 'ACTIVE' },
        include: { items: { orderBy: { createdAt: 'asc' } } },
      });
      return row ? mapCart(row) : null;
    }

    return null;
  }

  async getOrCreateActiveCart(owner: CartOwner): Promise<StoredCart> {
    const existing = await this.findActiveCart(owner);
    if (existing) return existing;

    const sessionToken = owner.customerId ? null : (owner.sessionToken ?? null);

    try {
      const created = await this.prisma.cart.create({
        data: {
          sessionToken,
          customerId: owner.customerId ?? null,
          status: 'ACTIVE',
        },
        include: { items: true },
      });
      return mapCart(created);
    } catch (error) {
      const isUniqueViolation =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002';

      if (!isUniqueViolation || !sessionToken) {
        throw error;
      }

      // Concorrência: outra requisição pode ter acabado de criar o carrinho ativo
      const concurrent = await this.findActiveCart(owner);
      if (concurrent) return concurrent;

      // Carrinho antigo (CONVERTED/MERGED) ainda segurava o sessionToken único
      await this.prisma.cart.updateMany({
        where: { sessionToken, status: { not: 'ACTIVE' } },
        data: { sessionToken: null },
      });

      const retried = await this.prisma.cart.create({
        data: {
          sessionToken,
          customerId: owner.customerId ?? null,
          status: 'ACTIVE',
        },
        include: { items: true },
      });
      return mapCart(retried);
    }
  }

  async upsertItemQuantity(
    cartId: string,
    variantId: string,
    quantity: number,
  ): Promise<StoredCart> {
    await this.prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId, variantId } },
      create: { cartId, variantId, quantity },
      update: { quantity },
    });

    const updated = await this.prisma.cart.findUniqueOrThrow({
      where: { id: cartId },
      include: { items: { orderBy: { createdAt: 'asc' } } },
    });
    return mapCart(updated);
  }

  async removeItem(cartId: string, variantId: string): Promise<StoredCart> {
    await this.prisma.cartItem.deleteMany({
      where: { cartId, variantId },
    });
    const updated = await this.prisma.cart.findUniqueOrThrow({
      where: { id: cartId },
      include: { items: { orderBy: { createdAt: 'asc' } } },
    });
    return mapCart(updated);
  }

  async mergeGuestCartToCustomer(
    guestCartId: string,
    customerId: string,
    mergedItems: StoredCartItem[],
  ): Promise<StoredCart> {
    return this.prisma.$transaction(async (tx) => {
      await tx.cart.update({
        where: { id: guestCartId },
        data: { status: 'MERGED', sessionToken: null },
      });

      let customerCart = await tx.cart.findFirst({
        where: { customerId, status: 'ACTIVE' },
      });
      if (!customerCart) {
        customerCart = await tx.cart.create({
          data: { customerId, status: 'ACTIVE' },
        });
      }

      for (const item of mergedItems) {
        await tx.cartItem.upsert({
          where: { cartId_variantId: { cartId: customerCart.id, variantId: item.variantId } },
          create: {
            cartId: customerCart.id,
            variantId: item.variantId,
            quantity: item.quantity,
          },
          update: { quantity: item.quantity },
        });
      }

      const full = await tx.cart.findUniqueOrThrow({
        where: { id: customerCart.id },
        include: { items: { orderBy: { createdAt: 'asc' } } },
      });
      return mapCart(full);
    });
  }
}
