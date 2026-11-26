import { NextResponse } from 'next/server';
import { ValidateCouponUseCase } from '@/modules/coupons/application/validate-coupon.use-case';
import { createCouponsDeps } from '@/modules/coupons/infrastructure/coupons-container';
import { handleCouponHttpError } from '@/modules/coupons/infrastructure/http-error';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { repository } = createCouponsDeps();
    const data = await new ValidateCouponUseCase(repository).execute(body);
    return NextResponse.json({ data });
  } catch (error) {
    return handleCouponHttpError(error);
  }
}
