import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { InventoryError } from '../domain/errors';

export function handleInventoryHttpError(error: unknown): NextResponse {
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

  if (error instanceof InventoryError) {
    const statusMap: Record<InventoryError['code'], number> = {
      VALIDATION_ERROR: 400,
      NOT_FOUND: 404,
      INSUFFICIENT_STOCK: 409,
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

  console.error('[InventoryAPI] Unexpected error:', error);
  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Erro interno ao processar requisição de estoque.',
      },
    },
    { status: 500 },
  );
}
