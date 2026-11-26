import { NextResponse } from 'next/server';
import { AdjustStockUseCase } from '@/modules/inventory/application/adjust-stock.use-case';
import { GetStockByVariantUseCase } from '@/modules/inventory/application/get-stock-by-variant.use-case';
import { handleInventoryHttpError } from '@/modules/inventory/infrastructure/http-error';
import { createInventoryDeps } from '@/modules/inventory/infrastructure/inventory-container';

export async function GET(
  _request: Request,
  context: { params: Promise<{ variantId: string }> },
) {
  try {
    const { variantId } = await context.params;
    const { repository } = createInventoryDeps();
    const data = await new GetStockByVariantUseCase(repository).execute(variantId);
    return NextResponse.json({ data });
  } catch (error) {
    return handleInventoryHttpError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ variantId: string }> },
) {
  try {
    const { variantId } = await context.params;
    const body = await request.json();
    const { repository, cacheInvalidator } = createInventoryDeps();
    const data = await new AdjustStockUseCase(repository, cacheInvalidator).execute(
      variantId,
      body,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return handleInventoryHttpError(error);
  }
}
