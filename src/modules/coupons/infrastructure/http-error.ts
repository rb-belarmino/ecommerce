import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { CouponError } from '../domain/errors';

export function handleCouponHttpError(error: unknown): NextResponse {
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

  if (error instanceof CouponError) {
    const statusMap: Record<CouponError['code'], number> = {
      VALIDATION_ERROR: 400,
      NOT_FOUND: 404,
      COUPON_INVALID: 422,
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

  console.error('[CouponAPI] Unexpected error:', error);
  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Erro interno ao validar cupom.',
      },
    },
    { status: 500 },
  );
}
