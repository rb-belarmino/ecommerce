import { emptyCartSummary, hydrateAndCalculateCart } from '../domain/cart-calculator';
import type { CartSummary } from '../domain/entities';
import type { CartOwner, CartRepositoryPort } from '../ports/cart-repository.port';
import type { CartVariantLookupPort } from '../ports/cart-variant-lookup.port';

export class GetCartUseCase {
  constructor(
    private readonly repository: CartRepositoryPort,
    private readonly variantLookup: CartVariantLookupPort,
  ) {}

  async execute(owner: CartOwner): Promise<CartSummary> {
    if (!owner.customerId && !owner.sessionToken) {
      return emptyCartSummary();
    }
    const cart = await this.repository.findActiveCart(owner);
    if (!cart || cart.items.length === 0) {
      return { ...emptyCartSummary(), id: cart?.id ?? null };
    }
    const variantsMap = await this.variantLookup.findVariantsByIds(
      cart.items.map((i) => i.variantId),
    );
    return hydrateAndCalculateCart(cart, variantsMap);
  }
}
