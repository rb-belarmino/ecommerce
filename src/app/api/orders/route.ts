import { NextResponse } from 'next/server';
import { requireAuth } from '@/modules/customers/infrastructure/auth-session';
import { ListCustomerOrdersUseCase } from '@/modules/orders/application/list-customer-orders.use-case';
import { handleOrderHttpError } from '@/modules/orders/infrastructure/http-error';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';

export async function GET() {
  try {
    const session = await requireAuth();
    const { repository } = createOrdersDeps();
    const data = await new ListCustomerOrdersUseCase(repository).execute(session.userId);
    return NextResponse.json({ data });
  } catch (error) {
    return handleOrderHttpError(error);
  }
}
