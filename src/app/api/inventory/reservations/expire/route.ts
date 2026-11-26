import { NextResponse } from 'next/server';
import { ExpireReservationsUseCase } from '@/modules/inventory/application/expire-reservations.use-case';
import { handleInventoryHttpError } from '@/modules/inventory/infrastructure/http-error';
import { createInventoryDeps } from '@/modules/inventory/infrastructure/inventory-container';

export async function POST() {
  try {
    const { repository, cacheInvalidator } = createInventoryDeps();
    const data = await new ExpireReservationsUseCase(repository, cacheInvalidator).execute();
    return NextResponse.json({ data });
  } catch (error) {
    return handleInventoryHttpError(error);
  }
}
