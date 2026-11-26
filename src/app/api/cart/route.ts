import { NextResponse } from 'next/server';
import { GetCartUseCase } from '@/modules/cart/application/get-cart.use-case';
import { createCartDeps } from '@/modules/cart/infrastructure/cart-container';
import { getCartSessionToken } from '@/modules/cart/infrastructure/cart-session';
import { handleCartHttpError } from '@/modules/cart/infrastructure/http-error';
import { getSessionUser } from '@/modules/customers/infrastructure/auth-session';

export async function GET() {
  try {
    const [authUser, sessionToken] = await Promise.all([
      getSessionUser(),
      getCartSessionToken(),
    ]);
    const { repository, variantLookup } = createCartDeps();
    const data = await new GetCartUseCase(repository, variantLookup).execute({
      customerId: authUser?.userId ?? null,
      sessionToken,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return handleCartHttpError(error);
  }
}
