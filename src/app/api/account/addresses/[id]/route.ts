import { NextResponse } from 'next/server';
import { AddressesUseCase } from '@/modules/customers/application/addresses.use-case';
import { requireAuth } from '@/modules/customers/infrastructure/auth-session';
import { createCustomersDeps } from '@/modules/customers/infrastructure/customers-container';
import { handleCustomerHttpError } from '@/modules/customers/infrastructure/http-error';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuth();
    const { id } = await context.params;
    const body = await request.json();
    const { repository } = createCustomersDeps();
    const data = await new AddressesUseCase(repository).update(id, session.userId, body);
    return NextResponse.json({ data });
  } catch (error) {
    return handleCustomerHttpError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuth();
    const { id } = await context.params;
    const { repository } = createCustomersDeps();
    await new AddressesUseCase(repository).remove(id, session.userId);
    return NextResponse.json({ data: { ok: true } });
  } catch (error) {
    return handleCustomerHttpError(error);
  }
}
