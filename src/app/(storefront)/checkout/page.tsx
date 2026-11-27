import { GetCartUseCase } from '@/modules/cart/application/get-cart.use-case';
import { createCartDeps } from '@/modules/cart/infrastructure/cart-container';
import { getCartSessionToken } from '@/modules/cart/infrastructure/cart-session';
import { AddressesUseCase } from '@/modules/customers/application/addresses.use-case';
import { ProfileUseCase } from '@/modules/customers/application/profile.use-case';
import { getSessionUser } from '@/modules/customers/infrastructure/auth-session';
import { createCustomersDeps } from '@/modules/customers/infrastructure/customers-container';
import { CheckoutView } from './checkout-view';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const [authUser, sessionToken] = await Promise.all([
    getSessionUser(),
    getCartSessionToken(),
  ]);

  const { repository: cartRepo, variantLookup } = createCartDeps();
  const initialCart = await new GetCartUseCase(cartRepo, variantLookup).execute({
    customerId: authUser?.userId ?? null,
    sessionToken,
  });

  let user = null;
  let savedAddresses: Awaited<ReturnType<AddressesUseCase['list']>> = [];
  if (authUser) {
    const { repository: customerRepo } = createCustomersDeps();
    [user, savedAddresses] = await Promise.all([
      new ProfileUseCase(customerRepo).getProfile(authUser.userId),
      new AddressesUseCase(customerRepo).list(authUser.userId),
    ]);
  }

  return (
    <CheckoutView
      initialCart={initialCart}
      user={user}
      savedAddresses={savedAddresses}
    />
  );
}
