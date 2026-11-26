import { NextResponse } from 'next/server';
import { ProfileUseCase } from '@/modules/customers/application/profile.use-case';
import { requireAuth } from '@/modules/customers/infrastructure/auth-session';
import { createCustomersDeps } from '@/modules/customers/infrastructure/customers-container';
import { handleCustomerHttpError } from '@/modules/customers/infrastructure/http-error';

export async function GET() {
  try {
    const session = await requireAuth();
    const { repository } = createCustomersDeps();
    const data = await new ProfileUseCase(repository).getProfile(session.userId);
    return NextResponse.json({ data });
  } catch (error) {
    return handleCustomerHttpError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const { repository } = createCustomersDeps();
    const data = await new ProfileUseCase(repository).updateProfile(session.userId, body);
    return NextResponse.json({ data });
  } catch (error) {
    return handleCustomerHttpError(error);
  }
}
