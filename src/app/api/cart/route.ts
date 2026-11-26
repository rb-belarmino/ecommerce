import { NextResponse } from 'next/server';
import { GetCartUseCase } from '@/modules/cart/application/get-cart.use-case';
import { createCartDeps } from '@/modules/cart/infrastructure/cart-container';
import { getCartSessionToken } from '@/modules/cart/infrastructure/cart-session';
import { handleCartHttpError } from '@/modules/cart/infrastructure/http-error';

export async function GET() {
  try {
    const sessionToken = await getCartSessionToken();
    const { repository, variantLookup } = createCartDeps();
    const data = await new GetCartUseCase(repository, variantLookup).execute({ sessionToken });
    return NextResponse.json({ data });
  } catch (error) {
    return handleCartHttpError(error);
  }
}
