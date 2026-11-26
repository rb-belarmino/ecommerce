import { hydrateAndCalculateCart } from '../domain/cart-calculator';
import type { CartSummary } from '../domain/entities';
import { CartError } from '../domain/errors';
import { addToCartSchema } from '../domain/validators';
import type { CartOwner, CartRepositoryPort } from '../ports/cart-repository.port';
import type { CartVariantLookupPort } from '../ports/cart-variant-lookup.port';

export class AddToCartUseCase {
  constructor(
    private readonly repository: CartRepositoryPort,
    private readonly variantLookup: CartVariantLookupPort,
  ) {}

  async execute(owner: CartOwner, rawInput: unknown): Promise<CartSummary> {
    const parsed = addToCartSchema.parse(rawInput);

    const existingCart = await this.repository.getOrCreateActiveCart(owner);
    const currentItem = existingCart.items.find((i) => i.variantId === parsed.variantId);
    const desiredQty = (currentItem?.quantity ?? 0) + parsed.quantity;

    const lookupIds = Array.from(
      new Set([...existingCart.items.map((i) => i.variantId), parsed.variantId]),
    );
    const variantsMap = await this.variantLookup.findVariantsByIds(lookupIds);
    const snapshot = variantsMap[parsed.variantId];

    if (!snapshot) {
      throw new CartError('NOT_FOUND', `Variante não encontrada: ${parsed.variantId}`);
    }
    if (!snapshot.isAvailable || snapshot.availableQuantity <= 0) {
      throw new CartError('INSUFFICIENT_STOCK', 'Esta variante está indisponível no momento.');
    }
    if (desiredQty > snapshot.availableQuantity) {
      throw new CartError(
        'INSUFFICIENT_STOCK',
        `Quantidade solicitada (${desiredQty}) excede o estoque disponível (${snapshot.availableQuantity}).`,
        { maxAvailable: snapshot.availableQuantity },
      );
    }

    const updatedCart = await this.repository.upsertItemQuantity(
      existingCart.id,
      parsed.variantId,
      desiredQty,
    );
    return hydrateAndCalculateCart(updatedCart, variantsMap);
  }
}
