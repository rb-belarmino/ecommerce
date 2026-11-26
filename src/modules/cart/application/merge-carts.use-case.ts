import { hydrateAndCalculateCart } from '../domain/cart-calculator';
import type { CartSummary, StoredCartItem } from '../domain/entities';
import { mergeCartsSchema } from '../domain/validators';
import type { CartRepositoryPort } from '../ports/cart-repository.port';
import type { CartVariantLookupPort } from '../ports/cart-variant-lookup.port';

export class MergeCartsUseCase {
  constructor(
    private readonly repository: CartRepositoryPort,
    private readonly variantLookup: CartVariantLookupPort,
  ) {}

  async execute(
    guestSessionToken: string | null,
    rawInput: unknown,
  ): Promise<CartSummary> {
    const { customerId } = mergeCartsSchema.parse(rawInput);

    const customerCart = await this.repository.getOrCreateActiveCart({ customerId });
    const guestCart = guestSessionToken
      ? await this.repository.findActiveCart({ sessionToken: guestSessionToken })
      : null;

    if (!guestCart || guestCart.items.length === 0) {
      const variantsMap = await this.variantLookup.findVariantsByIds(
        customerCart.items.map((i) => i.variantId),
      );
      return hydrateAndCalculateCart(customerCart, variantsMap);
    }

    const combinedByVariant = new Map<string, number>();
    for (const item of customerCart.items) {
      combinedByVariant.set(item.variantId, item.quantity);
    }
    for (const item of guestCart.items) {
      combinedByVariant.set(
        item.variantId,
        (combinedByVariant.get(item.variantId) ?? 0) + item.quantity,
      );
    }

    const allVariantIds = Array.from(combinedByVariant.keys());
    const variantsMap = await this.variantLookup.findVariantsByIds(allVariantIds);

    const cappedItems: StoredCartItem[] = [];
    for (const [variantId, qty] of combinedByVariant.entries()) {
      const snapshot = variantsMap[variantId];
      if (!snapshot || !snapshot.isAvailable || snapshot.availableQuantity <= 0) {
        continue;
      }
      const cappedQty = Math.min(qty, snapshot.availableQuantity);
      if (cappedQty > 0) {
        cappedItems.push({ variantId, quantity: cappedQty });
      }
    }

    const merged = await this.repository.mergeGuestCartToCustomer(
      guestCart.id,
      customerId,
      cappedItems,
    );

    const finalMap = await this.variantLookup.findVariantsByIds(
      merged.items.map((i) => i.variantId),
    );
    return hydrateAndCalculateCart(merged, finalMap);
  }
}
