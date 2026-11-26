import { NextResponse } from 'next/server';
import { ConfirmReservationUseCase } from '@/modules/inventory/application/confirm-reservation.use-case';
import { handleInventoryHttpError } from '@/modules/inventory/infrastructure/http-error';
import { createInventoryDeps } from '@/modules/inventory/infrastructure/inventory-container';

export async function POST(
  _request: Request,
  context: { params: Promise<{ referenceId: string }> },
) {
  try {
    const { referenceId } = await context.params;
    const { repository } = createInventoryDeps();
    const data = await new ConfirmReservationUseCase(repository).execute(referenceId);
    return NextResponse.json({ data });
  } catch (error) {
    return handleInventoryHttpError(error);
  }
}
