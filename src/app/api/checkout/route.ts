import { NextResponse } from 'next/server';
import { getCartSessionToken } from '@/modules/cart/infrastructure/cart-session';
import { getSessionUser } from '@/modules/customers/infrastructure/auth-session';
import { PlaceOrderUseCase } from '@/modules/orders/application/place-order.use-case';
import { attachGuestOrderCookie } from '@/modules/orders/infrastructure/guest-order-cookie';
import { handleOrderHttpError } from '@/modules/orders/infrastructure/http-error';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const [authUser, sessionToken] = await Promise.all([
      getSessionUser(),
      getCartSessionToken(),
    ]);

    const { repository, cartPort, stockPort, shippingPort, couponPort, accountPort } =
      createOrdersDeps();

    const order = await new PlaceOrderUseCase(
      repository,
      cartPort,
      stockPort,
      shippingPort,
      couponPort,
      accountPort,
    ).execute({ customerId: authUser?.userId ?? null, sessionToken }, body);

    const response = NextResponse.json({ data: order }, { status: 201 });
    if (!authUser) {
      attachGuestOrderCookie(response, order.guestAccessToken);
    }
    return response;
  } catch (error) {
    return handleOrderHttpError(error);
  }
}
