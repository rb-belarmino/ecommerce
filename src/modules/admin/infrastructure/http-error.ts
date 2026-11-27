import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { CatalogError } from '@/modules/catalog/domain/errors';
import { CouponError } from '@/modules/coupons/domain/errors';
import { CustomerError } from '@/modules/customers/domain/errors';
import { InventoryError } from '@/modules/inventory/domain/errors';
import { OrderError } from '@/modules/orders/domain/errors';
import { AdminError } from '../domain/errors';

export function handleAdminApiError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: 'Dados inválidos.', details: error.flatten() },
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

  if (error instanceof AdminError) {
    const statusMap = {
      UNAUTHORIZED: 401,
      FORBIDDEN: 403,
      NOT_FOUND: 404,
      VALIDATION_ERROR: 400,
      CONFLICT: 409,
    } as const;
    return NextResponse.json({ error: error.message }, { status: statusMap[error.code] });
  }

  if (error instanceof CatalogError) {
    const statusMap = {
      NOT_FOUND: 404,
      CONFLICT: 409,
      VALIDATION_ERROR: 400,
      ATTRIBUTE_VALUE_IN_USE: 409,
    } as const;
    return NextResponse.json({ error: error.message }, { status: statusMap[error.code] });
  }

  if (error instanceof InventoryError) {
    const statusMap = {
      NOT_FOUND: 404,
      INSUFFICIENT_STOCK: 409,
      VALIDATION_ERROR: 400,
      CONFLICT: 409,
    } as const;
    return NextResponse.json({ error: error.message }, { status: statusMap[error.code] });
  }

  if (error instanceof OrderError) {
    const statusMap = {
      NOT_FOUND: 404,
      VALIDATION_ERROR: 400,
      CONFLICT: 409,
      UNAUTHORIZED: 401,
      FORBIDDEN: 403,
      INSUFFICIENT_STOCK: 409,
    } as const;
    return NextResponse.json({ error: error.message }, { status: statusMap[error.code] });
  }

  if (error instanceof CouponError) {
    const statusMap = {
      VALIDATION_ERROR: 400,
      NOT_FOUND: 404,
      COUPON_INVALID: 409,
    } as const;
    return NextResponse.json(
      { error: error.message },
      { status: statusMap[error.code] ?? 400 },
    );
  }

  console.error('[AdminAPI] Unexpected error:', error);
  return NextResponse.json({ error: 'Erro interno ao processar requisição.' }, { status: 500 });
}
