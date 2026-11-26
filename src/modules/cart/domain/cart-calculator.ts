import type {
  CartItemStatus,
  CartSummary,
  HydratedCartItem,
  StoredCart,
} from './entities';
import type { CartVariantSnapshot } from '../ports/cart-variant-lookup.port';

export function emptyCartSummary(): CartSummary {
  return {
    id: null,
    items: [],
    totalItems: 0,
    subtotalCents: 0,
    hasUnavailableItems: false,
    canCheckout: false,
  };
}

export function hydrateAndCalculateCart(
  cart: StoredCart | null,
  variantsMap: Record<string, CartVariantSnapshot>,
): CartSummary {
  if (!cart || cart.items.length === 0) {
    return { ...emptyCartSummary(), id: cart?.id ?? null };
  }

  let totalItems = 0;
  let subtotalCents = 0;
  let hasUnavailableItems = false;

  const items: HydratedCartItem[] = cart.items.map((item) => {
    const snapshot = variantsMap[item.variantId];
    if (!snapshot || !snapshot.isAvailable || snapshot.availableQuantity <= 0) {
      hasUnavailableItems = true;
      return {
        variantId: item.variantId,
        sku: snapshot?.sku ?? 'INDISPONÍVEL',
        productTitle: snapshot?.productTitle ?? 'Produto indisponível',
        productSlug: snapshot?.productSlug ?? '',
        attributesSummary: snapshot?.attributesSummary ?? '',
        imageUrl: snapshot?.imageUrl ?? null,
        quantity: item.quantity,
        unitPriceCents: snapshot?.effectivePriceCents ?? 0,
        lineTotalCents: 0,
        availableQuantity: 0,
        status: 'UNAVAILABLE' satisfies CartItemStatus,
      };
    }

    const exceedsStock = item.quantity > snapshot.availableQuantity;
    if (exceedsStock) {
      hasUnavailableItems = true;
    }

    const status: CartItemStatus = exceedsStock ? 'EXCEEDS_STOCK' : 'AVAILABLE';
    const purchasableQty = Math.min(item.quantity, snapshot.availableQuantity);
    const lineTotalCents = snapshot.effectivePriceCents * purchasableQty;

    totalItems += item.quantity;
    if (!exceedsStock) {
      subtotalCents += lineTotalCents;
    } else {
      subtotalCents += lineTotalCents;
    }

    return {
      variantId: item.variantId,
      sku: snapshot.sku,
      productTitle: snapshot.productTitle,
      productSlug: snapshot.productSlug,
      attributesSummary: snapshot.attributesSummary,
      imageUrl: snapshot.imageUrl,
      quantity: item.quantity,
      unitPriceCents: snapshot.effectivePriceCents,
      lineTotalCents,
      availableQuantity: snapshot.availableQuantity,
      status,
    };
  });

  return {
    id: cart.id,
    items,
    totalItems,
    subtotalCents,
    hasUnavailableItems,
    canCheckout: items.length > 0 && !hasUnavailableItems,
  };
}
