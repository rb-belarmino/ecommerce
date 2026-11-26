import type { StoredCart, StoredCartItem } from '../domain/entities';
import type { CartOwner, CartRepositoryPort } from '../ports/cart-repository.port';

export class InMemoryCartRepository implements CartRepositoryPort {
  private carts: StoredCart[] = [];
  private seq = 1;

  private nextId(prefix: string): string {
    return `${prefix}_${this.seq++}`;
  }

  async findActiveCart(owner: CartOwner): Promise<StoredCart | null> {
    if (owner.customerId) {
      return (
        this.carts.find((c) => c.customerId === owner.customerId && c.status === 'ACTIVE') ?? null
      );
    }
    if (owner.sessionToken) {
      return (
        this.carts.find(
          (c) => c.sessionToken === owner.sessionToken && c.status === 'ACTIVE',
        ) ?? null
      );
    }
    return null;
  }

  async getOrCreateActiveCart(owner: CartOwner): Promise<StoredCart> {
    const existing = await this.findActiveCart(owner);
    if (existing) return existing;

    const created: StoredCart = {
      id: this.nextId('cart'),
      sessionToken: owner.customerId ? null : owner.sessionToken ?? null,
      customerId: owner.customerId ?? null,
      status: 'ACTIVE',
      items: [],
    };
    this.carts.push(created);
    return created;
  }

  async upsertItemQuantity(
    cartId: string,
    variantId: string,
    quantity: number,
  ): Promise<StoredCart> {
    const cart = this.carts.find((c) => c.id === cartId)!;
    const existing = cart.items.find((i) => i.variantId === variantId);
    if (existing) {
      existing.quantity = quantity;
    } else {
      cart.items.push({ variantId, quantity });
    }
    return { ...cart, items: cart.items.map((i) => ({ ...i })) };
  }

  async removeItem(cartId: string, variantId: string): Promise<StoredCart> {
    const cart = this.carts.find((c) => c.id === cartId)!;
    cart.items = cart.items.filter((i) => i.variantId !== variantId);
    return { ...cart, items: cart.items.map((i) => ({ ...i })) };
  }

  async mergeGuestCartToCustomer(
    guestCartId: string,
    customerId: string,
    mergedItems: StoredCartItem[],
  ): Promise<StoredCart> {
    const guest = this.carts.find((c) => c.id === guestCartId);
    if (guest) guest.status = 'MERGED';

    const customerCart = await this.getOrCreateActiveCart({ customerId });
    customerCart.items = mergedItems.map((i) => ({ ...i }));
    return { ...customerCart, items: customerCart.items.map((i) => ({ ...i })) };
  }
}
