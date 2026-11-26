import { evaluateCouponDiscount } from '../domain/coupon-calculator';
import type { AppliedCouponResult } from '../domain/entities';
import { CouponError } from '../domain/errors';
import { validateCouponSchema } from '../domain/validators';
import type { CouponRepositoryPort } from '../ports/coupon-repository.port';

export class ValidateCouponUseCase {
  constructor(private readonly repository: CouponRepositoryPort) {}

  async execute(rawInput: unknown, now = new Date()): Promise<AppliedCouponResult> {
    const { code, subtotalCents } = validateCouponSchema.parse(rawInput);
    const coupon = await this.repository.findByCode(code);
    if (!coupon) {
      throw new CouponError('NOT_FOUND', `Cupom não encontrado: ${code}`);
    }
    return evaluateCouponDiscount(coupon, subtotalCents, now);
  }
}
