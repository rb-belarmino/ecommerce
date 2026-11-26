import { describe, expect, it } from 'vitest';
import { ConfirmReservationUseCase } from '@/modules/inventory/application/confirm-reservation.use-case';
import { RefundStockUseCase } from '@/modules/inventory/application/refund-stock.use-case';
import { ReserveStockUseCase } from '@/modules/inventory/application/reserve-stock.use-case';
import { InMemoryInventoryRepository } from '@/modules/inventory/infrastructure/in-memory-inventory.repository';

describe('Inventory concurrency, atomicity, idempotency & lifecycle (US2)', () => {
  it('garante exatamente 1 reserva aprovada sob 20 requisições concorrentes para a última unidade', async () => {
    const repo = new InMemoryInventoryRepository();
    repo.seedStock('var_last', 1);
    const reserve = new ReserveStockUseCase(repo);

    const results = await Promise.allSettled(
      Array.from({ length: 20 }, (_, i) =>
        reserve.execute({
          referenceId: `order_${i}`,
          items: [{ variantId: 'var_last', quantity: 1 }],
        }),
      ),
    );

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(19);

    const { stock } = await repo.getStockByVariantId('var_last');
    expect(stock.onHand).toBe(1);
    expect(stock.reserved).toBe(1);
    expect(stock.available).toBe(0);
  });

  it('executa rollback tudo-ou-nada em reserva multi-SKU se um item não tiver saldo', async () => {
    const repo = new InMemoryInventoryRepository();
    repo.seedStock('var_a', 5);
    repo.seedStock('var_b', 1);
    const reserve = new ReserveStockUseCase(repo);

    await expect(
      reserve.execute({
        referenceId: 'order_fail',
        items: [
          { variantId: 'var_a', quantity: 2 },
          { variantId: 'var_b', quantity: 3 },
        ],
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' });

    const stockA = await repo.getStockByVariantId('var_a');
    expect(stockA.stock.reserved).toBe(0);
    expect(stockA.stock.available).toBe(5);
  });

  it('é idempotente por referenceId e suporta expiração híbrida, confirmação e estorno', async () => {
    const repo = new InMemoryInventoryRepository();
    repo.seedStock('var_1', 5);

    const reserve = new ReserveStockUseCase(repo);
    const confirm = new ConfirmReservationUseCase(repo);
    const refund = new RefundStockUseCase(repo);

    // Reserva expirada no passado (simulada diretamente no repo)
    await repo.reserveStock({
      referenceId: 'expired_order',
      items: [{ variantId: 'var_1', quantity: 5 }],
      expiresAt: new Date(Date.now() - 1000),
    });

    // Nova reserva libera a expirada automaticamente sob demanda!
    const first = await reserve.execute({
      referenceId: 'order_ok',
      items: [{ variantId: 'var_1', quantity: 2 }],
    });
    expect(first.created).toBe(true);

    // Repetição com mesmo referenceId é idempotente
    const second = await reserve.execute({
      referenceId: 'order_ok',
      items: [{ variantId: 'var_1', quantity: 2 }],
    });
    expect(second.created).toBe(false);
    expect((await repo.getStockByVariantId('var_1')).stock.reserved).toBe(2);

    // Confirmação (idempotente)
    await confirm.execute('order_ok');
    await confirm.execute('order_ok');
    const afterConfirm = await repo.getStockByVariantId('var_1');
    expect(afterConfirm.stock.onHand).toBe(3);
    expect(afterConfirm.stock.reserved).toBe(0);

    // Estorno (idempotente)
    await refund.execute('order_ok', 'Cliente cancelou');
    await refund.execute('order_ok', 'Cliente cancelou');
    const afterRefund = await repo.getStockByVariantId('var_1');
    expect(afterRefund.stock.onHand).toBe(5);
  });
});
