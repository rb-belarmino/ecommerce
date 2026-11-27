import { NextRequest, NextResponse } from 'next/server';
import { adminCouponUpdateSchema } from '@/modules/admin/domain/validators';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { createCouponsDeps } from '@/modules/coupons/infrastructure/coupons-container';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ couponId: string }> },
) {
  try {
    await requireAdmin();
    const { couponId } = await context.params;
    const body = await request.json();
    const parsed = adminCouponUpdateSchema.parse(body);

    const { repository } = createCouponsDeps();
    const updated = await repository.update(couponId, {
      ...(parsed.type !== undefined ? { type: parsed.type } : {}),
      ...(parsed.value !== undefined ? { value: parsed.value } : {}),
      ...(parsed.minOrderCents !== undefined ? { minOrderCents: parsed.minOrderCents } : {}),
      ...(parsed.maxUses !== undefined ? { maxUses: parsed.maxUses } : {}),
      ...(parsed.expiresAt !== undefined
        ? { expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null }
        : {}),
      ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
    });
    return NextResponse.json(updated);
  } catch (error) {
    return handleAdminApiError(error);
  }
}
