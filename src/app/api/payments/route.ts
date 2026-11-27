import { NextResponse } from 'next/server';
import { getSessionUser } from '@/modules/customers/infrastructure/auth-session';
import { getGuestOrderTokenCookie } from '@/modules/orders/infrastructure/guest-order-cookie';
import { CreatePaymentUseCase } from '@/modules/payments/application/create-payment.use-case';
import { handlePaymentHttpError } from '@/modules/payments/infrastructure/http-error';
import { createPaymentsDeps } from '@/modules/payments/infrastructure/payments-container';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const [authUser, cookieGuestToken] = await Promise.all([
      getSessionUser(),
      getGuestOrderTokenCookie(),
    ]);

    const { repository, gateway, orderPort, appUrl } = createPaymentsDeps();
    const data = await new CreatePaymentUseCase(
      repository,
      gateway,
      orderPort,
      appUrl,
    ).execute(body, {
      userId: authUser?.userId ?? null,
      role: authUser?.role ?? null,
      cookieGuestToken,
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return handlePaymentHttpError(error);
  }
}
