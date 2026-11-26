import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { AddToCartUseCase } from '@/modules/cart/application/add-to-cart.use-case';
import { createCartDeps } from '@/modules/cart/infrastructure/cart-container';
import {
  attachCartSessionCookie,
  getCartSessionToken,
} from '@/modules/cart/infrastructure/cart-session';
import { handleCartHttpError } from '@/modules/cart/infrastructure/http-error';
import { getSessionUser } from '@/modules/customers/infrastructure/auth-session';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const [authUser, existingToken] = await Promise.all([
      getSessionUser(),
      getCartSessionToken(),
    ]);
    const sessionToken = authUser ? null : existingToken ?? crypto.randomUUID();

    const { repository, variantLookup } = createCartDeps();
    const data = await new AddToCartUseCase(repository, variantLookup).execute(
      { customerId: authUser?.userId ?? null, sessionToken },
      body,
    );

    const response = NextResponse.json({ data }, { status: 201 });
    if (!authUser && !existingToken && sessionToken) {
      attachCartSessionCookie(response, sessionToken);
    }
    return response;
  } catch (error) {
    return handleCartHttpError(error);
  }
}
