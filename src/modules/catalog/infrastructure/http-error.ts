import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { CatalogError } from '../domain/errors';

export function handleCatalogHttpError(error: unknown): NextResponse {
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

  if (error instanceof CatalogError) {
    const statusMap: Record<CatalogError['code'], number> = {
      VALIDATION_ERROR: 400,
      NOT_FOUND: 404,
      CONFLICT: 409,
      ATTRIBUTE_VALUE_IN_USE: 409,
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

  console.error('[CatalogAPI] Unexpected error:', error);
  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Erro interno ao processar requisição do catálogo.',
      },
    },
    { status: 500 },
  );
}
