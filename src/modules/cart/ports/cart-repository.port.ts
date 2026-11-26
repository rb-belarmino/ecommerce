import type { StoredCart, StoredCartItem } from '../domain/entities';

export interface CartOwner {
  sessionToken?: string | null;
  customerId?: string | null;
}

export interface CartRepositoryPort {
  findActiveCart(owner: CartOwner): Promise<StoredCart | null>;
  getOrCreateActiveCart(owner: CartOwner): Promise<StoredCart>;
  upsertItemQuantity(cartId: string, variantId: string, quantity: number): Promise<StoredCart>;
  removeItem(cartId: string, variantId: string): Promise<StoredCart>;
  mergeGuestCartToCustomer(
    guestCartId: string,
    customerId: string,
    mergedItems: StoredCartItem[],
  ): Promise<StoredCart>;
}
