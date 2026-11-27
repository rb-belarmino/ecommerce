import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { OrderError } from '@/modules/orders/domain/errors';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';
import { GetOrderPaymentsUseCase } from '@/modules/payments/application/get-order-payments.use-case';
import { createPaymentsDeps } from '@/modules/payments/infrastructure/payments-container';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> },
) {
  try {
    await requireAdmin();
    const { orderNumber } = await context.params;
    const { repository } = createOrdersDeps();
    const order = await repository.findByOrderNumber(orderNumber);
    if (!order) {
      throw new OrderError('NOT_FOUND', `Pedido não encontrado: ${orderNumber}`);
    }

    const paymentsDeps = createPaymentsDeps();
    const payments = await new GetOrderPaymentsUseCase(paymentsDeps.repository).execute(
      order.id,
    );
    const requiresManualRefund =
      order.status === 'CANCELLED' &&
      payments.some((p) => p.status === 'APPROVED') &&
      !payments.some((p) => p.status === 'REFUNDED');

    return NextResponse.json({
      order,
      payments,
      requiresManualRefund,
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
