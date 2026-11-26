import { NextResponse } from 'next/server';
import { getCartSessionToken } from '@/modules/cart/infrastructure/cart-session';
import { RegisterCustomerUseCase } from '@/modules/customers/application/register-customer.use-case';
import { attachAuthCookie } from '@/modules/customers/infrastructure/auth-session';
import { createCustomersDeps } from '@/modules/customers/infrastructure/customers-container';
import { handleCustomerHttpError } from '@/modules/customers/infrastructure/http-error';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const guestSessionToken = await getCartSessionToken();
    const { repository, hasher, cartMerger } = createCustomersDeps();

    const user = await new RegisterCustomerUseCase(repository, hasher, cartMerger).execute(
      body,
      guestSessionToken,
    );

    const response = NextResponse.json({ data: user }, { status: 201 });
    attachAuthCookie(response, user.id, user.role);
    return response;
  } catch (error) {
    return handleCustomerHttpError(error);
  }
}
