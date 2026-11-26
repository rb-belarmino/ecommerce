import { describe, expect, it } from 'vitest';
import { CreateAttributeUseCase } from '@/modules/catalog/application/create-attribute.use-case';
import { CreateCategoryUseCase } from '@/modules/catalog/application/create-category.use-case';
import { CreateProductUseCase } from '@/modules/catalog/application/create-product.use-case';
import { GetProductBySlugUseCase } from '@/modules/catalog/application/get-product-by-slug.use-case';
import { ListProductsUseCase } from '@/modules/catalog/application/list-products.use-case';
import { ActiveStatusAvailabilityAdapter } from '@/modules/catalog/infrastructure/active-status-availability.adapter';
import { InMemoryCatalogRepository } from '@/modules/catalog/infrastructure/in-memory-catalog.repository';

describe('Catalog listing, filtering & PDP integration (in-memory)', () => {
  async function seedCatalog() {
    const repo = new InMemoryCatalogRepository();
    const availability = new ActiveStatusAvailabilityAdapter();

    const roupas = await new CreateCategoryUseCase(repo).execute({
      name: 'Roupas',
      slug: 'roupas',
    });
    const camisetas = await new CreateCategoryUseCase(repo).execute({
      name: 'Camisetas',
      slug: 'camisetas',
      parentId: roupas.id,
    });
    const acessorios = await new CreateCategoryUseCase(repo).execute({
      name: 'Acessórios',
      slug: 'acessorios',
    });

    const cor = await new CreateAttributeUseCase(repo).execute({
      name: 'Cor',
      slug: 'cor',
      displayType: 'COLOR_SWATCH',
      values: [
        { value: 'Azul', slug: 'azul', colorHex: '#1E40AF' },
        { value: 'Preto', slug: 'preto', colorHex: '#111827' },
      ],
    });
    const [azul, preto] = cor.values;

    const createProduct = new CreateProductUseCase(repo);

    await createProduct.execute({
      title: 'Camiseta Básica',
      slug: 'camiseta-basica',
      description: 'Algodão',
      status: 'ACTIVE',
      categoryId: camisetas.id,
      variants: [
        {
          sku: 'CAM-AZU',
          priceCents: 8000,
          promoPriceCents: 6990,
          weightGrams: 200,
          heightCm: 4,
          widthCm: 25,
          lengthCm: 30,
          attributeValueIds: [azul.id],
        },
        {
          sku: 'CAM-PRT',
          priceCents: 9000,
          weightGrams: 200,
          heightCm: 4,
          widthCm: 25,
          lengthCm: 30,
          attributeValueIds: [preto.id],
        },
      ],
    });

    await createProduct.execute({
      title: 'Boné Sem Estoque',
      slug: 'bone-sem-estoque',
      description: 'Boné',
      status: 'ACTIVE',
      categoryId: acessorios.id,
      variants: [
        {
          sku: 'BON-PRT',
          priceCents: 5000,
          weightGrams: 120,
          heightCm: 10,
          widthCm: 20,
          lengthCm: 20,
          isActive: false,
          attributeValueIds: [preto.id],
        },
      ],
    });

    return { repo, availability };
  }

  it('filtra por categoria pai incluindo subcategorias e por atributo ativo', async () => {
    const { repo, availability } = await seedCatalog();
    const listUseCase = new ListProductsUseCase(repo, availability);

    const byParentCategory = await listUseCase.execute({
      categorySlug: 'roupas',
      page: 1,
      pageSize: 12,
    });
    expect(byParentCategory.items).toHaveLength(1);
    expect(byParentCategory.items[0].slug).toBe('camiseta-basica');
    expect(byParentCategory.items[0].priceSummary).toEqual({
      mode: 'FROM',
      minEffectivePriceCents: 6990,
      hasPromo: true,
    });

    const byAttrPreto = await listUseCase.execute({
      attributeValueSlugs: ['preto'],
      page: 1,
      pageSize: 12,
    });
    // Boné tem variante Preto inativa, logo não entra no filtro de variantes ativas
    expect(byAttrPreto.items.map((i) => i.slug)).toEqual(['camiseta-basica']);
  });

  it('exibe produto publicado sem variantes ativas como indisponível na vitrine e na PDP', async () => {
    const { repo, availability } = await seedCatalog();
    const listUseCase = new ListProductsUseCase(repo, availability);
    const detailUseCase = new GetProductBySlugUseCase(repo, availability);

    const all = await listUseCase.execute({ page: 1, pageSize: 12 });
    const boneCard = all.items.find((i) => i.slug === 'bone-sem-estoque');
    expect(boneCard?.isAvailable).toBe(false);
    expect(boneCard?.priceSummary.mode).toBe('UNAVAILABLE');

    const boneDetail = await detailUseCase.execute('bone-sem-estoque');
    expect(boneDetail.isAvailable).toBe(false);
    expect(boneDetail.autoSelectVariantId).toBeNull();
  });
});
