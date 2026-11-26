import { MergeCartsUseCase } from '@/modules/cart/application/merge-carts.use-case';
import { createCartDeps } from '@/modules/cart/infrastructure/cart-container';
import type { CartMergerPort } from '../ports/cart-merger.port';

export class CartModuleMergerAdapter implements CartMergerPort {
  async mergeGuestCartToCustomer(
    guestSessionToken: string | null,
    customerId: string,
  ): Promise<void> {
    if (!guestSessionToken) return;
    const { repository, variantLookup } = createCartDeps();
    await new MergeCartsUseCase(repository, variantLookup).execute(guestSessionToken, {
      customerId,
    });
  }
}
