import { NextRequest, NextResponse } from 'next/server';
import { adminStockAdjustSchema } from '@/modules/admin/domain/validators';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { AdjustStockUseCase } from '@/modules/inventory/application/adjust-stock.use-case';
import { createInventoryDeps } from '@/modules/inventory/infrastructure/inventory-container';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ variantId: string }> },
) {
  try {
    await requireAdmin();
    const { variantId } = await context.params;
    const body = await request.json();
    const parsed = adminStockAdjustSchema.parse(body);

    const { repository, cacheInvalidator } = createInventoryDeps();
    const stock = await new AdjustStockUseCase(repository, cacheInvalidator).execute(variantId, {
      type: 'ADJUSTMENT',
      quantityDelta: parsed.delta,
      reason: parsed.reason,
    });
    return NextResponse.json({
      variantId: stock.variantId,
      availableQuantity: Math.max(0, stock.onHand - stock.reserved),
      reservedQuantity: stock.reserved,
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
