import { emptyCartSummary, hydrateAndCalculateCart } from '../domain/cart-calculator';
import type { CartSummary } from '../domain/entities';
import type { CartOwner, CartRepositoryPort } from '../ports/cart-repository.port';
import type { CartVariantLookupPort } from '../ports/cart-variant-lookup.port';

export class RemoveCartItemUseCase {
  constructor(
    private readonly repository: CartRepositoryPort,
    private readonly variantLookup: CartVariantLookupPort,
  ) {}

  async execute(owner: CartOwner, variantId: string): Promise<CartSummary> {
    const cart = await this.repository.findActiveCart(owner);
    if (!cart) {
      return emptyCartSummary();
    }

    const updated = await this.repository.removeItem(cart.id, variantId);
    const variantsMap = await this.variantLookup.findVariantsByIds(
      updated.items.map((i) => i.variantId),
    );
    return hydrateAndCalculateCart(updated, variantsMap);
  }
}
