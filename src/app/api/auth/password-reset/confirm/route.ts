import { NextResponse } from 'next/server';
import { PasswordResetUseCase } from '@/modules/customers/application/password-reset.use-case';
import { createCustomersDeps } from '@/modules/customers/infrastructure/customers-container';
import { handleCustomerHttpError } from '@/modules/customers/infrastructure/http-error';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { repository, hasher, emailSender } = createCustomersDeps();
    const data = await new PasswordResetUseCase(repository, hasher, emailSender).confirmReset(
      body,
    );
    return NextResponse.json({ data });
  } catch (error) {
    return handleCustomerHttpError(error);
  }
}
