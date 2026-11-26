import { describe, expect, it, vi } from 'vitest';
import { AdjustStockUseCase } from '@/modules/inventory/application/adjust-stock.use-case';
import { GetStockByVariantUseCase } from '@/modules/inventory/application/get-stock-by-variant.use-case';
import { ReserveStockUseCase } from '@/modules/inventory/application/reserve-stock.use-case';
import { InMemoryInventoryRepository } from '@/modules/inventory/infrastructure/in-memory-inventory.repository';

describe('AdjustStockUseCase & audit movements (US3)', () => {
  it('registra movimentações, invalida cache ao cruzar 0 ↔ >0 e bloqueia ajuste abaixo de reserved', async () => {
    const repo = new InMemoryInventoryRepository();
    const invalidateCatalog = vi.fn();
    const adjust = new AdjustStockUseCase(repo, { invalidateCatalog });
    const reserve = new ReserveStockUseCase(repo, { invalidateCatalog });
    const getStock = new GetStockByVariantUseCase(repo);

    // Entrada inicial 0 -> 5 cruza fronteira 0 -> >0
    const created = await adjust.execute('var_1', {
      type: 'INBOUND',
      quantityDelta: 5,
      reason: 'Nota fiscal 101',
      lowStockThreshold: 3,
    });
    expect(created.onHand).toBe(5);
    expect(created.isLowStock).toBe(false);
    expect(invalidateCatalog).toHaveBeenCalledTimes(1);

    // Reserva 3 unidades -> disponível cai para 2 (<= threshold 3 -> isLowStock = true)
    await reserve.execute({
      referenceId: 'ord_1',
      items: [{ variantId: 'var_1', quantity: 3 }],
    });
    const afterReserve = await getStock.execute('var_1');
    expect(afterReserve.stock.available).toBe(2);
    expect(afterReserve.stock.isLowStock).toBe(true);

    // Tenta ajustar -3 (onHand iria para 2 < reserved 3) -> deve falhar
    await expect(
      adjust.execute('var_1', {
        type: 'ADJUSTMENT',
        quantityDelta: -3,
        reason: 'Inventário rotativo',
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' });

    // Extrato auditável tem INBOUND e RESERVE
    const history = await getStock.execute('var_1');
    expect(history.movements.map((m) => m.type)).toEqual(['RESERVE', 'INBOUND']);
  });
});
