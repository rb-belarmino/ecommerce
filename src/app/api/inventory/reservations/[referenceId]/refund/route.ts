import { NextResponse } from 'next/server';
import { RefundStockUseCase } from '@/modules/inventory/application/refund-stock.use-case';
import { handleInventoryHttpError } from '@/modules/inventory/infrastructure/http-error';
import { createInventoryDeps } from '@/modules/inventory/infrastructure/inventory-container';

export async function POST(
  request: Request,
  context: { params: Promise<{ referenceId: string }> },
) {
  try {
    const { referenceId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as { reason?: string };
    const { repository, cacheInvalidator } = createInventoryDeps();
    const data = await new RefundStockUseCase(repository, cacheInvalidator).execute(
      referenceId,
      body.reason,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return handleInventoryHttpError(error);
  }
}
