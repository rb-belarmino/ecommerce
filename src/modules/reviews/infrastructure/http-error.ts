import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { CustomerError } from '@/modules/customers/domain/errors';
import { ReviewError } from '../domain/errors';

export function handleReviewApiError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: 'Dados da avaliação inválidos.', details: error.flatten() },
      { status: 400 },
    );
  }
  if (error instanceof CustomerError) {
    if (error.code === 'UNAUTHORIZED') {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    if (error.code === 'FORBIDDEN') {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
  }
  if (error instanceof ReviewError) {
    const statusMap = {
      VALIDATION_ERROR: 400,
      UNAUTHORIZED: 401,
      NOT_FOUND: 404,
      CONFLICT: 409,
    } as const;
    return NextResponse.json({ error: error.message }, { status: statusMap[error.code] });
  }
  return NextResponse.json({ error: 'Erro interno ao processar avaliação.' }, { status: 500 });
}
