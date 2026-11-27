import { NextRequest, NextResponse } from 'next/server';
import {
  adminCouponCreateSchema,
} from '@/modules/admin/domain/validators';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { createCouponsDeps } from '@/modules/coupons/infrastructure/coupons-container';

export async function GET() {
  try {
    await requireAdmin();
    const { repository } = createCouponsDeps();
    const coupons = await repository.listAll();
    return NextResponse.json({ items: coupons });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const parsed = adminCouponCreateSchema.parse(body);

    const { repository } = createCouponsDeps();
    const coupon = await repository.create({
      code: parsed.code,
      type: parsed.type,
      value: parsed.value,
      minOrderCents: parsed.minOrderCents ?? null,
      maxUses: parsed.maxUses ?? null,
      expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
      isActive: parsed.isActive,
    });
    return NextResponse.json(coupon, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
