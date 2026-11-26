import type { Coupon } from '../domain/entities';

export interface CouponRepositoryPort {
  findByCode(code: string): Promise<Coupon | null>;
}
