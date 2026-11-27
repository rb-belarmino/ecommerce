import type { Coupon, CouponType } from '../domain/entities';

export interface CreateCouponInput {
  code: string;
  type: CouponType;
  value: number;
  minOrderCents?: number | null;
  maxUses?: number | null;
  expiresAt?: Date | null;
  isActive: boolean;
}

export interface UpdateCouponInput {
  type?: CouponType;
  value?: number;
  minOrderCents?: number | null;
  maxUses?: number | null;
  expiresAt?: Date | null;
  isActive?: boolean;
}

export interface CouponRepositoryPort {
  findByCode(code: string): Promise<Coupon | null>;
  findById(id: string): Promise<Coupon | null>;
  listAll(): Promise<Coupon[]>;
  create(input: CreateCouponInput): Promise<Coupon>;
  update(id: string, input: UpdateCouponInput): Promise<Coupon>;
}
