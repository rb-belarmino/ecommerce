import { notFound } from 'next/navigation';
import { getSessionUser } from '@/modules/customers/infrastructure/auth-session';
import { GetOrderUseCase } from '@/modules/orders/application/get-order.use-case';
import { OrderError } from '@/modules/orders/domain/errors';
import { getGuestOrderTokenCookie } from '@/modules/orders/infrastructure/guest-order-cookie';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';
import { GetOrderPaymentsUseCase } from '@/modules/payments/application/get-order-payments.use-case';
import { createPaymentsDeps } from '@/modules/payments/infrastructure/payments-container';
import { OrderDetailView } from './order-detail-view';

export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { orderNumber } = await params;
  const sp = await searchParams;
  const [authUser, cookieToken] = await Promise.all([
    getSessionUser(),
    getGuestOrderTokenCookie(),
  ]);
  const guestToken = sp.token ?? cookieToken;

  const { repository } = createOrdersDeps();
  let order;
  try {
    order = await new GetOrderUseCase(repository).execute(orderNumber, {
      userId: authUser?.userId ?? null,
      role: authUser?.role ?? null,
      guestToken,
    });
  } catch (error) {
    if (error instanceof OrderError && (error.code === 'NOT_FOUND' || error.code === 'FORBIDDEN')) {
      notFound();
    }
    throw error;
  }

  const { repository: paymentRepo } = createPaymentsDeps();
  const initialPayments = await new GetOrderPaymentsUseCase(paymentRepo).execute(order.id);

  return (
    <OrderDetailView
      initialOrder={order}
      initialPayments={initialPayments}
      guestToken={guestToken}
    />
  );
}
