import { formatBrlFromCents } from '@/shared/utils/money';
import type { AppliedCouponResult, Coupon } from './entities';
import { CouponError } from './errors';

export function evaluateCouponDiscount(
  coupon: Coupon,
  subtotalCents: number,
  now = new Date(),
): AppliedCouponResult {
  if (!coupon.isActive) {
    throw new CouponError('COUPON_INVALID', 'Este cupom está inativo.');
  }

  if (coupon.startsAt && coupon.startsAt > now) {
    throw new CouponError('COUPON_INVALID', 'Este cupom ainda não está vigente.');
  }

  if (coupon.expiresAt && coupon.expiresAt <= now) {
    throw new CouponError('COUPON_INVALID', 'Este cupom expirou.');
  }

  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    throw new CouponError('COUPON_INVALID', 'Este cupom atingiu o limite máximo de utilizações.');
  }

  if (coupon.minOrderCents !== null && subtotalCents < coupon.minOrderCents) {
    throw new CouponError(
      'COUPON_INVALID',
      `Valor mínimo de ${formatBrlFromCents(coupon.minOrderCents)} em produtos para usar este cupom.`,
    );
  }

  const rawDiscount =
    coupon.type === 'PERCENTAGE'
      ? Math.floor((subtotalCents * coupon.value) / 100)
      : coupon.value;

  const discountCents = Math.max(0, Math.min(rawDiscount, subtotalCents));

  return {
    code: coupon.code,
    type: coupon.type,
    value: coupon.value,
    discountCents,
  };
}
