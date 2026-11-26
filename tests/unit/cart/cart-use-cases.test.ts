import { describe, expect, it } from 'vitest';
import { AddToCartUseCase } from '@/modules/cart/application/add-to-cart.use-case';
import { GetCartUseCase } from '@/modules/cart/application/get-cart.use-case';
import { MergeCartsUseCase } from '@/modules/cart/application/merge-carts.use-case';
import { UpdateCartItemUseCase } from '@/modules/cart/application/update-cart-item.use-case';
import { InMemoryCartRepository } from '@/modules/cart/infrastructure/in-memory-cart.repository';
import type {
  CartVariantLookupPort,
  CartVariantSnapshot,
} from '@/modules/cart/ports/cart-variant-lookup.port';

class FakeVariantLookup implements CartVariantLookupPort {
  public store: Record<string, CartVariantSnapshot> = {};

  async findVariantsByIds(variantIds: string[]): Promise<Record<string, CartVariantSnapshot>> {
    const out: Record<string, CartVariantSnapshot> = {};
    for (const id of variantIds) {
      if (this.store[id]) out[id] = this.store[id];
    }
    return out;
  }
}

describe('Cart use cases & calculator (Spec 003)', () => {
  function setup() {
    const repo = new InMemoryCartRepository();
    const lookup = new FakeVariantLookup();
    lookup.store = {
      var_1: {
        variantId: 'var_1',
        sku: 'CAM-AZU-P',
        productTitle: 'Camiseta',
        productSlug: 'camiseta',
        attributesSummary: 'Cor: Azul · Tamanho: P',
        imageUrl: null,
        effectivePriceCents: 7990,
        isAvailable: true,
        availableQuantity: 3,
      },
      var_2: {
        variantId: 'var_2',
        sku: 'CAN-350',
        productTitle: 'Caneca',
        productSlug: 'caneca',
        attributesSummary: '',
        imageUrl: null,
        effectivePriceCents: 4990,
        isAvailable: true,
        availableQuantity: 10,
      },
    };
    return { repo, lookup };
  }

  it('consolida SKUs repetidos, bloqueia acima do estoque e remove item com qty=0', async () => {
    const { repo, lookup } = setup();
    const add = new AddToCartUseCase(repo, lookup);
    const update = new UpdateCartItemUseCase(repo, lookup);

    const c1 = await add.execute({ sessionToken: 'sess_1' }, { variantId: 'var_1', quantity: 1 });
    expect(c1.totalItems).toBe(1);
    expect(c1.subtotalCents).toBe(7990);

    const c2 = await add.execute({ sessionToken: 'sess_1' }, { variantId: 'var_1', quantity: 2 });
    expect(c2.items).toHaveLength(1);
    expect(c2.totalItems).toBe(3);
    expect(c2.subtotalCents).toBe(7990 * 3);

    // Tentar adicionar +1 (total seria 4 > disponível 3) deve falhar
    await expect(
      add.execute({ sessionToken: 'sess_1' }, { variantId: 'var_1', quantity: 1 }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' });

    // Atualizar para 0 remove o item
    const c3 = await update.execute({ sessionToken: 'sess_1' }, 'var_1', { quantity: 0 });
    expect(c3.items).toHaveLength(0);
    expect(c3.subtotalCents).toBe(0);
  });

  it('exclui item indisponível do subtotal comprável e bloqueia checkout', async () => {
    const { repo, lookup } = setup();
    const add = new AddToCartUseCase(repo, lookup);
    const getCart = new GetCartUseCase(repo, lookup);

    await add.execute({ sessionToken: 'sess_2' }, { variantId: 'var_1', quantity: 2 });
    await add.execute({ sessionToken: 'sess_2' }, { variantId: 'var_2', quantity: 1 });

    // var_1 zera estoque depois de adicionado
    lookup.store.var_1.isAvailable = false;
    lookup.store.var_1.availableQuantity = 0;

    const summary = await getCart.execute({ sessionToken: 'sess_2' });
    expect(summary.hasUnavailableItems).toBe(true);
    expect(summary.canCheckout).toBe(false);
    expect(summary.subtotalCents).toBe(4990);
    expect(summary.items.find((i) => i.variantId === 'var_1')?.status).toBe('UNAVAILABLE');
  });

  it('mescla carrinho de visitante para cliente respeitando teto de estoque disponível', async () => {
    const { repo, lookup } = setup();
    const add = new AddToCartUseCase(repo, lookup);
    const merge = new MergeCartsUseCase(repo, lookup);

    await add.execute({ sessionToken: 'guest_1' }, { variantId: 'var_1', quantity: 2 });
    await add.execute({ customerId: 'cust_1' }, { variantId: 'var_1', quantity: 2 });
    await add.execute({ customerId: 'cust_1' }, { variantId: 'var_2', quantity: 1 });

    // var_1 tem disponível 3 -> 2 + 2 = 4 deve ser limitado a 3
    const merged = await merge.execute('guest_1', { customerId: 'cust_1' });
    expect(merged.items.find((i) => i.variantId === 'var_1')?.quantity).toBe(3);
    expect(merged.items.find((i) => i.variantId === 'var_2')?.quantity).toBe(1);
    expect(merged.canCheckout).toBe(true);
  });
});
