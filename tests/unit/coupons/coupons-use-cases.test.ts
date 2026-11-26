import { describe, expect, it } from 'vitest';
import { ValidateCouponUseCase } from '@/modules/coupons/application/validate-coupon.use-case';
import { InMemoryCouponRepository } from '@/modules/coupons/infrastructure/in-memory-coupon.repository';

describe('ValidateCouponUseCase (Spec 005)', () => {
  function setupRepo() {
    const repo = new InMemoryCouponRepository();
    repo.seed([
      {
        id: 'c1',
        code: 'BEMVINDO10',
        type: 'PERCENTAGE',
        value: 10,
        minOrderCents: 5000,
        maxUses: 10,
        usedCount: 2,
        startsAt: null,
        expiresAt: null,
        isActive: true,
      },
      {
        id: 'c2',
        code: 'FIXO100',
        type: 'FIXED',
        value: 10000,
        minOrderCents: null,
        maxUses: null,
        usedCount: 0,
        startsAt: null,
        expiresAt: null,
        isActive: true,
      },
      {
        id: 'c3',
        code: 'EXPIRADO',
        type: 'FIXED',
        value: 1000,
        minOrderCents: null,
        maxUses: null,
        usedCount: 0,
        startsAt: null,
        expiresAt: new Date(Date.now() - 1000),
        isActive: true,
      },
      {
        id: 'c4',
        code: 'ESGOTADO',
        type: 'FIXED',
        value: 1000,
        minOrderCents: null,
        maxUses: 5,
        usedCount: 5,
        startsAt: null,
        expiresAt: null,
        isActive: true,
      },
    ]);
    return repo;
  }

  it('aplica desconto percentual case-insensitive e limita desconto fixo ao subtotal', async () => {
    const useCase = new ValidateCouponUseCase(setupRepo());

    const pct = await useCase.execute({ code: ' bemvindo10 ', subtotalCents: 10000 });
    expect(pct.code).toBe('BEMVINDO10');
    expect(pct.discountCents).toBe(1000);

    const fixed = await useCase.execute({ code: 'FIXO100', subtotalCents: 6000 });
    expect(fixed.discountCents).toBe(6000); // nunca negativo
  });

  it('rejeita cupom expirado, esgotado ou abaixo do valor mínimo', async () => {
    const useCase = new ValidateCouponUseCase(setupRepo());

    await expect(
      useCase.execute({ code: 'BEMVINDO10', subtotalCents: 3000 }),
    ).rejects.toMatchObject({ code: 'COUPON_INVALID' });

    await expect(
      useCase.execute({ code: 'EXPIRADO', subtotalCents: 10000 }),
    ).rejects.toMatchObject({ code: 'COUPON_INVALID' });

    await expect(
      useCase.execute({ code: 'ESGOTADO', subtotalCents: 10000 }),
    ).rejects.toMatchObject({ code: 'COUPON_INVALID' });
  });
});
