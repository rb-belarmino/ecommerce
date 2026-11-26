import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { ShippingError } from '../domain/errors';

export function handleShippingHttpError(error: unknown): NextResponse {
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

  if (error instanceof ShippingError) {
    const statusMap: Record<ShippingError['code'], number> = {
      VALIDATION_ERROR: 400,
      NOT_FOUND: 404,
      SHIPPING_UNAVAILABLE: 502,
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

  console.error('[ShippingAPI] Unexpected error:', error);
  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Erro interno ao calcular frete.',
      },
    },
    { status: 500 },
  );
}
