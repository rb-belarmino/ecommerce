import { NextResponse } from 'next/server';
import { HandlePaymentWebhookUseCase } from '@/modules/payments/application/handle-payment-webhook.use-case';
import { handlePaymentHttpError } from '@/modules/payments/infrastructure/http-error';
import { createPaymentsDeps } from '@/modules/payments/infrastructure/payments-container';

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const headers: Record<string, string | null> = {
      'x-signature': request.headers.get('x-signature'),
      'x-request-id': request.headers.get('x-request-id'),
    };

    const { repository, gateway, orderPort } = createPaymentsDeps();
    const data = await new HandlePaymentWebhookUseCase(
      repository,
      gateway,
      orderPort,
    ).execute({ headers, rawBody });

    return NextResponse.json({ data });
  } catch (error) {
    return handlePaymentHttpError(error);
  }
}
