import { NextResponse } from 'next/server';
import { attachAuthCookie } from '@/modules/customers/infrastructure/auth-session';
import { ClaimGuestOrderAccountUseCase } from '@/modules/orders/application/claim-guest-order-account.use-case';
import { getGuestOrderTokenCookie } from '@/modules/orders/infrastructure/guest-order-cookie';
import { handleOrderHttpError } from '@/modules/orders/infrastructure/http-error';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';

export async function POST(
  request: Request,
  context: { params: Promise<{ orderNumber: string }> },
) {
  try {
    const { orderNumber } = await context.params;
    const body = (await request.json()) as { token?: string; password: string; marketingOptIn?: boolean };
    const cookieToken = await getGuestOrderTokenCookie();
    const guestToken = body.token ?? cookieToken;

    const { repository, accountPort } = createOrdersDeps();
    const result = await new ClaimGuestOrderAccountUseCase(repository, accountPort).execute(
      orderNumber,
      guestToken,
      body,
    );

    const response = NextResponse.json({ data: result }, { status: 201 });
    attachAuthCookie(response, result.user.id, result.user.role);
    return response;
  } catch (error) {
    return handleOrderHttpError(error);
  }
}
