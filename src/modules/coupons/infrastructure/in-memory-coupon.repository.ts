import type { Coupon } from '../domain/entities';
import { CouponError } from '../domain/errors';
import type {
  CouponRepositoryPort,
  CreateCouponInput,
  UpdateCouponInput,
} from '../ports/coupon-repository.port';

export class InMemoryCouponRepository implements CouponRepositoryPort {
  private coupons: Coupon[] = [];
  private seq = 1;

  seed(coupons: Coupon[]): void {
    this.coupons = [...coupons];
  }

  async findByCode(code: string): Promise<Coupon | null> {
    const normalized = code.trim().toUpperCase();
    return this.coupons.find((c) => c.code === normalized) ?? null;
  }

  async findById(id: string): Promise<Coupon | null> {
    return this.coupons.find((c) => c.id === id) ?? null;
  }

  async listAll(): Promise<Coupon[]> {
    return [...this.coupons];
  }

  async create(input: CreateCouponInput): Promise<Coupon> {
    const normalized = input.code.trim().toUpperCase();
    if (this.coupons.some((c) => c.code === normalized)) {
      throw new CouponError('COUPON_INVALID', `Já existe um cupom com o código ${normalized}.`);
    }
    const created: Coupon = {
      id: `cpn_${this.seq++}`,
      code: normalized,
      type: input.type,
      value: input.value,
      minOrderCents: input.minOrderCents ?? null,
      maxUses: input.maxUses ?? null,
      usedCount: 0,
      startsAt: null,
      expiresAt: input.expiresAt ?? null,
      isActive: input.isActive,
    };
    this.coupons.unshift(created);
    return created;
  }

  async update(id: string, input: UpdateCouponInput): Promise<Coupon> {
    const idx = this.coupons.findIndex((c) => c.id === id);
    if (idx === -1) {
      throw new CouponError('NOT_FOUND', `Cupom não encontrado: ${id}`);
    }
    const updated: Coupon = {
      ...this.coupons[idx],
      ...input,
    };
    this.coupons[idx] = updated;
    return updated;
  }
}
