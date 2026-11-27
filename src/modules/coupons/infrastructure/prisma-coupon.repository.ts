import { Prisma, type PrismaClient } from '@prisma/client';
import type { Coupon } from '../domain/entities';
import { CouponError } from '../domain/errors';
import type {
  CouponRepositoryPort,
  CreateCouponInput,
  UpdateCouponInput,
} from '../ports/coupon-repository.port';

export class PrismaCouponRepository implements CouponRepositoryPort {
  constructor(private readonly prisma: PrismaClient) {}

  async findByCode(code: string): Promise<Coupon | null> {
    return this.prisma.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
  }

  async findById(id: string): Promise<Coupon | null> {
    return this.prisma.coupon.findUnique({ where: { id } });
  }

  async listAll(): Promise<Coupon[]> {
    return this.prisma.coupon.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(input: CreateCouponInput): Promise<Coupon> {
    const normalized = input.code.trim().toUpperCase();
    try {
      return await this.prisma.coupon.create({
        data: {
          code: normalized,
          type: input.type,
          value: input.value,
          minOrderCents: input.minOrderCents ?? null,
          maxUses: input.maxUses ?? null,
          expiresAt: input.expiresAt ?? null,
          isActive: input.isActive,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new CouponError('COUPON_INVALID', `Já existe um cupom com o código ${normalized}.`);
      }
      throw error;
    }
  }

  async update(id: string, input: UpdateCouponInput): Promise<Coupon> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new CouponError('NOT_FOUND', `Cupom não encontrado: ${id}`);
    }
    return this.prisma.coupon.update({
      where: { id },
      data: {
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.value !== undefined ? { value: input.value } : {}),
        ...(input.minOrderCents !== undefined ? { minOrderCents: input.minOrderCents } : {}),
        ...(input.maxUses !== undefined ? { maxUses: input.maxUses } : {}),
        ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
  }
}
