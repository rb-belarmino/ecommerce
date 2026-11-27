import { NextResponse } from 'next/server';
import { requireAdmin } from '@/modules/customers/infrastructure/auth-session';
import { TransitionOrderStatusUseCase } from '@/modules/orders/application/transition-order-status.use-case';
import { handleOrderHttpError } from '@/modules/orders/infrastructure/http-error';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';

export async function POST(
  request: Request,
  context: { params: Promise<{ orderNumber: string }> },
) {
  try {
    await requireAdmin();
    const { orderNumber } = await context.params;
    const body = await request.json();
    const { repository, stockPort } = createOrdersDeps();
    const data = await new TransitionOrderStatusUseCase(repository, stockPort).execute(
      orderNumber,
      body,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return handleOrderHttpError(error);
  }
}
