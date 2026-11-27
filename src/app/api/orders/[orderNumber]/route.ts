import { NextResponse } from 'next/server';
import { getSessionUser } from '@/modules/customers/infrastructure/auth-session';
import { GetOrderUseCase } from '@/modules/orders/application/get-order.use-case';
import { getGuestOrderTokenCookie } from '@/modules/orders/infrastructure/guest-order-cookie';
import { handleOrderHttpError } from '@/modules/orders/infrastructure/http-error';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';

export async function GET(
  request: Request,
  context: { params: Promise<{ orderNumber: string }> },
) {
  try {
    const { orderNumber } = await context.params;
    const { searchParams } = new URL(request.url);
    const [authUser, cookieToken] = await Promise.all([
      getSessionUser(),
      getGuestOrderTokenCookie(),
    ]);

    const guestToken = searchParams.get('token') ?? cookieToken;
    const { repository } = createOrdersDeps();

    const data = await new GetOrderUseCase(repository).execute(orderNumber, {
      userId: authUser?.userId ?? null,
      role: authUser?.role ?? null,
      guestToken,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return handleOrderHttpError(error);
  }
}
