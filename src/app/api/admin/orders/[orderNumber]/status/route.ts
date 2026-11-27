import { NextRequest, NextResponse } from 'next/server';
import { adminOrderTransitionSchema } from '@/modules/admin/domain/validators';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { TransitionOrderStatusUseCase } from '@/modules/orders/application/transition-order-status.use-case';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';
import { GetOrderPaymentsUseCase } from '@/modules/payments/application/get-order-payments.use-case';
import { createPaymentsDeps } from '@/modules/payments/infrastructure/payments-container';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> },
) {
  try {
    await requireAdmin();
    const { orderNumber } = await context.params;
    const body = await request.json();
    const parsed = adminOrderTransitionSchema.parse(body);

    const { repository, stockPort } = createOrdersDeps();
    const updatedOrder = await new TransitionOrderStatusUseCase(repository, stockPort).execute(
      orderNumber,
      {
        toStatus: parsed.targetStatus,
        trackingCode: parsed.trackingCode,
      },
    );

    let requiresManualRefund = false;
    if (updatedOrder.status === 'CANCELLED') {
      const paymentsDeps = createPaymentsDeps();
      const payments = await new GetOrderPaymentsUseCase(paymentsDeps.repository).execute(
        updatedOrder.id,
      );
      requiresManualRefund =
        payments.some((p) => p.status === 'APPROVED') &&
        !payments.some((p) => p.status === 'REFUNDED');
    }

    return NextResponse.json({
      order: updatedOrder,
      requiresManualRefund,
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
