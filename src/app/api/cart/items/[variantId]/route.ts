import { NextResponse } from 'next/server';
import { RemoveCartItemUseCase } from '@/modules/cart/application/remove-cart-item.use-case';
import { UpdateCartItemUseCase } from '@/modules/cart/application/update-cart-item.use-case';
import { createCartDeps } from '@/modules/cart/infrastructure/cart-container';
import { getCartSessionToken } from '@/modules/cart/infrastructure/cart-session';
import { handleCartHttpError } from '@/modules/cart/infrastructure/http-error';
import { getSessionUser } from '@/modules/customers/infrastructure/auth-session';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ variantId: string }> },
) {
  try {
    const { variantId } = await context.params;
    const body = await request.json();
    const [authUser, sessionToken] = await Promise.all([
      getSessionUser(),
      getCartSessionToken(),
    ]);
    const { repository, variantLookup } = createCartDeps();
    const data = await new UpdateCartItemUseCase(repository, variantLookup).execute(
      { customerId: authUser?.userId ?? null, sessionToken },
      variantId,
      body,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return handleCartHttpError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ variantId: string }> },
) {
  try {
    const { variantId } = await context.params;
    const [authUser, sessionToken] = await Promise.all([
      getSessionUser(),
      getCartSessionToken(),
    ]);
    const { repository, variantLookup } = createCartDeps();
    const data = await new RemoveCartItemUseCase(repository, variantLookup).execute(
      { customerId: authUser?.userId ?? null, sessionToken },
      variantId,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return handleCartHttpError(error);
  }
}
