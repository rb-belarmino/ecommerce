import type { Coupon } from '../domain/entities';
import type { CouponRepositoryPort } from '../ports/coupon-repository.port';

export class InMemoryCouponRepository implements CouponRepositoryPort {
  private coupons: Coupon[] = [];

  seed(coupons: Coupon[]): void {
    this.coupons = [...coupons];
  }

  async findByCode(code: string): Promise<Coupon | null> {
    const normalized = code.trim().toUpperCase();
    return this.coupons.find((c) => c.code === normalized) ?? null;
  }
}
