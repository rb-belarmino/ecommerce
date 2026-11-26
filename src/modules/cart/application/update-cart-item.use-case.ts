import { emptyCartSummary, hydrateAndCalculateCart } from '../domain/cart-calculator';
import type { CartSummary } from '../domain/entities';
import { CartError } from '../domain/errors';
import { updateCartItemSchema } from '../domain/validators';
import type { CartOwner, CartRepositoryPort } from '../ports/cart-repository.port';
import type { CartVariantLookupPort } from '../ports/cart-variant-lookup.port';

export class UpdateCartItemUseCase {
  constructor(
    private readonly repository: CartRepositoryPort,
    private readonly variantLookup: CartVariantLookupPort,
  ) {}

  async execute(
    owner: CartOwner,
    variantId: string,
    rawInput: unknown,
  ): Promise<CartSummary> {
    const parsed = updateCartItemSchema.parse(rawInput);
    const cart = await this.repository.findActiveCart(owner);
    if (!cart) {
      return emptyCartSummary();
    }

    if (parsed.quantity === 0) {
      const updated = await this.repository.removeItem(cart.id, variantId);
      const variantsMap = await this.variantLookup.findVariantsByIds(
        updated.items.map((i) => i.variantId),
      );
      return hydrateAndCalculateCart(updated, variantsMap);
    }

    const lookupIds = Array.from(new Set([...cart.items.map((i) => i.variantId), variantId]));
    const variantsMap = await this.variantLookup.findVariantsByIds(lookupIds);
    const snapshot = variantsMap[variantId];

    if (!snapshot || !snapshot.isAvailable || snapshot.availableQuantity <= 0) {
      throw new CartError('INSUFFICIENT_STOCK', 'Esta variante está indisponível no momento.');
    }
    if (parsed.quantity > snapshot.availableQuantity) {
      throw new CartError(
        'INSUFFICIENT_STOCK',
        `Limite máximo disponível: ${snapshot.availableQuantity} unidade(s).`,
        { maxAvailable: snapshot.availableQuantity },
      );
    }

    const updated = await this.repository.upsertItemQuantity(cart.id, variantId, parsed.quantity);
    return hydrateAndCalculateCart(updated, variantsMap);
  }
}
