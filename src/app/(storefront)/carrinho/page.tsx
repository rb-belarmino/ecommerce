import { GetCartUseCase } from '@/modules/cart/application/get-cart.use-case';
import { createCartDeps } from '@/modules/cart/infrastructure/cart-container';
import { getCartSessionToken } from '@/modules/cart/infrastructure/cart-session';
import { CartView } from './cart-view';

export const dynamic = 'force-dynamic';

export default async function CartPage() {
  const sessionToken = await getCartSessionToken();
  const { repository, variantLookup } = createCartDeps();
  const initialCart = await new GetCartUseCase(repository, variantLookup).execute({
    sessionToken,
  });

  return <CartView initialCart={initialCart} />;
}
