import { NextResponse } from 'next/server';
import { MergeCartsUseCase } from '@/modules/cart/application/merge-carts.use-case';
import { createCartDeps } from '@/modules/cart/infrastructure/cart-container';
import { getCartSessionToken } from '@/modules/cart/infrastructure/cart-session';
import { handleCartHttpError } from '@/modules/cart/infrastructure/http-error';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const sessionToken = await getCartSessionToken();
    const { repository, variantLookup } = createCartDeps();
    const data = await new MergeCartsUseCase(repository, variantLookup).execute(
      sessionToken,
      body,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return handleCartHttpError(error);
  }
}
