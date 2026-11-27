import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { OrderError } from '@/modules/orders/domain/errors';
import { PaymentError } from '../domain/errors';

export function handlePaymentHttpError(error: unknown): NextResponse {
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

  if (error instanceof PaymentError || error instanceof OrderError) {
    const statusMap: Record<string, number> = {
      VALIDATION_ERROR: 400,
      UNAUTHORIZED: 401,
      FORBIDDEN: 403,
      NOT_FOUND: 404,
      CONFLICT: 409,
      GATEWAY_ERROR: 502,
    };
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: statusMap[error.code] ?? 500 },
    );
  }

  console.error('[PaymentsAPI] Unexpected error:', error);
  return NextResponse.json(
    { error: { code: 'INTERNAL_ERROR', message: 'Erro interno no processamento de pagamento.' } },
    { status: 500 },
  );
}
