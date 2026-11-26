import { NextResponse } from 'next/server';
import { ReserveStockUseCase } from '@/modules/inventory/application/reserve-stock.use-case';
import { handleInventoryHttpError } from '@/modules/inventory/infrastructure/http-error';
import { createInventoryDeps } from '@/modules/inventory/infrastructure/inventory-container';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { repository, cacheInvalidator } = createInventoryDeps();
    const result = await new ReserveStockUseCase(repository, cacheInvalidator).execute(body);
    return NextResponse.json(
      { data: result.reservation },
      { status: result.created ? 201 : 200 },
    );
  } catch (error) {
    return handleInventoryHttpError(error);
  }
}
