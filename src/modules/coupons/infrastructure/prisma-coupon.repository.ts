import type { PrismaClient } from '@prisma/client';
import type { Coupon } from '../domain/entities';
import type { CouponRepositoryPort } from '../ports/coupon-repository.port';

export class PrismaCouponRepository implements CouponRepositoryPort {
  constructor(private readonly prisma: PrismaClient) {}

  async findByCode(code: string): Promise<Coupon | null> {
    return this.prisma.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
  }
}
