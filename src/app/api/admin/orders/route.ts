import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { ListAdminOrdersUseCase } from '@/modules/orders/application/list-admin-orders.use-case';
import type { OrderStatus } from '@/modules/orders/domain/entities';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';

const VALID_STATUSES: OrderStatus[] = [
  'PENDING_PAYMENT',
  'PAID',
  'PREPARING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get('status');
    const status = VALID_STATUSES.includes(statusParam as OrderStatus)
      ? (statusParam as OrderStatus)
      : undefined;
    const search = searchParams.get('search') ?? undefined;
    const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('limit') ?? '20') || 20));

    const { repository } = createOrdersDeps();
    const result = await new ListAdminOrdersUseCase(repository).execute({
      status,
      search,
      page,
      pageSize,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleAdminApiError(error);
  }
}
