import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { CustomerError } from '../domain/errors';

export function handleCustomerHttpError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Dados de entrada inválidos.',
          details: error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  if (error instanceof CustomerError) {
    const statusMap: Record<CustomerError['code'], number> = {
      VALIDATION_ERROR: 400,
      UNAUTHORIZED: 401,
      FORBIDDEN: 403,
      NOT_FOUND: 404,
      CONFLICT: 409,
    };
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      },
      { status: statusMap[error.code] },
    );
  }

  console.error('[CustomerAPI] Unexpected error:', error);
  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Erro interno ao processar requisição de cliente.',
      },
    },
    { status: 500 },
  );
}
