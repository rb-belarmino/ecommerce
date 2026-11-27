import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { CouponError } from '@/modules/coupons/domain/errors';
import { CustomerError } from '@/modules/customers/domain/errors';
import { InventoryError } from '@/modules/inventory/domain/errors';
import { ShippingError } from '@/modules/shipping/domain/errors';
import { OrderError } from '../domain/errors';

export function handleOrderHttpError(error: unknown): NextResponse {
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

  if (error instanceof OrderError) {
    const statusMap: Record<OrderError['code'], number> = {
      VALIDATION_ERROR: 400,
      UNAUTHORIZED: 401,
      FORBIDDEN: 403,
      NOT_FOUND: 404,
      CONFLICT: 409,
      INSUFFICIENT_STOCK: 409,
    };
    return NextResponse.json(
      { error: { code: error.code, message: error.message, details: error.details } },
      { status: statusMap[error.code] },
    );
  }

  if (error instanceof InventoryError && error.code === 'INSUFFICIENT_STOCK') {
    return NextResponse.json(
      { error: { code: 'INSUFFICIENT_STOCK', message: error.message } },
      { status: 409 },
    );
  }

  if (error instanceof CouponError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.code === 'NOT_FOUND' ? 404 : 422 },
    );
  }

  if (error instanceof ShippingError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.code === 'SHIPPING_UNAVAILABLE' ? 502 : 400 },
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
      { error: { code: error.code, message: error.message } },
      { status: statusMap[error.code] },
    );
  }

  console.error('[OrdersAPI] Unexpected error:', error);
  return NextResponse.json(
    { error: { code: 'INTERNAL_ERROR', message: 'Erro interno ao processar pedido.' } },
    { status: 500 },
  );
}
