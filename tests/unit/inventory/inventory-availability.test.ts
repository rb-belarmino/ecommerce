import { describe, expect, it } from 'vitest';
import { CreateAttributeUseCase } from '@/modules/catalog/application/create-attribute.use-case';
import { CreateCategoryUseCase } from '@/modules/catalog/application/create-category.use-case';
import { CreateProductUseCase } from '@/modules/catalog/application/create-product.use-case';
import { GetProductBySlugUseCase } from '@/modules/catalog/application/get-product-by-slug.use-case';
import { InMemoryCatalogRepository } from '@/modules/catalog/infrastructure/in-memory-catalog.repository';
import { InMemoryInventoryRepository } from '@/modules/inventory/infrastructure/in-memory-inventory.repository';
import { InventoryAvailabilityAdapter } from '@/modules/inventory/infrastructure/inventory-availability.adapter';

describe('InventoryAvailabilityAdapter + Catalog integration (US1)', () => {
  it('reflete saldo zero, SKU não inicializado e alerta de estoque baixo na PDP', async () => {
    const catalogRepo = new InMemoryCatalogRepository();
    const inventoryRepo = new InMemoryInventoryRepository();
    const availability = new InventoryAvailabilityAdapter(inventoryRepo);

    const cat = await new CreateCategoryUseCase(catalogRepo).execute({
      name: 'Camisetas',
      slug: 'camisetas',
    });
    const cor = await new CreateAttributeUseCase(catalogRepo).execute({
      name: 'Cor',
      slug: 'cor',
      displayType: 'COLOR_SWATCH',
      values: [
        { value: 'Azul', slug: 'azul', colorHex: '#1E40AF' },
        { value: 'Preto', slug: 'preto', colorHex: '#111827' },
        { value: 'Verde', slug: 'verde', colorHex: '#15803D' },
      ],
    });
    const [azul, preto, verde] = cor.values;

    const product = await new CreateProductUseCase(catalogRepo).execute({
      title: 'Camiseta Estoque',
      slug: 'camiseta-estoque',
      description: 'Teste estoque',
      status: 'ACTIVE',
      categoryId: cat.id,
      variants: [
        {
          sku: 'SKU-LOW',
          priceCents: 7990,
          weightGrams: 200,
          heightCm: 4,
          widthCm: 20,
          lengthCm: 25,
          attributeValueIds: [azul.id],
        },
        {
          sku: 'SKU-ZERO',
          priceCents: 7990,
          weightGrams: 200,
          heightCm: 4,
          widthCm: 20,
          lengthCm: 25,
          attributeValueIds: [preto.id],
        },
        {
          sku: 'SKU-UNINIT',
          priceCents: 7990,
          weightGrams: 200,
          heightCm: 4,
          widthCm: 20,
          lengthCm: 25,
          attributeValueIds: [verde.id],
        },
      ],
    });

    inventoryRepo.seedStock(product.variants[0].id, 3, 5); // low stock!
    inventoryRepo.seedStock(product.variants[1].id, 0, 5); // zero stock
    // variants[2] não inicializada -> 0

    const detail = await new GetProductBySlugUseCase(catalogRepo, availability).execute(
      'camiseta-estoque',
    );

    const low = detail.variants.find((v) => v.sku === 'SKU-LOW')!;
    const zero = detail.variants.find((v) => v.sku === 'SKU-ZERO')!;
    const uninit = detail.variants.find((v) => v.sku === 'SKU-UNINIT')!;

    expect(low.isAvailable).toBe(true);
    expect(low.availableQuantity).toBe(3);
    expect(low.isLowStock).toBe(true);

    expect(zero.isAvailable).toBe(false);
    expect(zero.availableQuantity).toBe(0);

    expect(uninit.isAvailable).toBe(false);
    expect(uninit.availableQuantity).toBe(0);
  });
});
