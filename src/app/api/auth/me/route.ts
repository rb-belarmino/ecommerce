import { NextResponse } from 'next/server';
import { ProfileUseCase } from '@/modules/customers/application/profile.use-case';
import { getSessionUser } from '@/modules/customers/infrastructure/auth-session';
import { createCustomersDeps } from '@/modules/customers/infrastructure/customers-container';
import { handleCustomerHttpError } from '@/modules/customers/infrastructure/http-error';

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ data: null });
    }
    const { repository } = createCustomersDeps();
    const user = await new ProfileUseCase(repository).getProfile(session.userId);
    return NextResponse.json({ data: user });
  } catch (error) {
    return handleCustomerHttpError(error);
  }
}
