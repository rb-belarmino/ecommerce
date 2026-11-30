import { describe, expect, it } from 'vitest';
import { CreateCategoryUseCase } from '@/modules/catalog/application/create-category.use-case';
import { CreateProductUseCase } from '@/modules/catalog/application/create-product.use-case';
import { DeleteProductUseCase } from '@/modules/catalog/application/delete-product.use-case';
import { CatalogError } from '@/modules/catalog/domain/errors';
import { InMemoryCatalogRepository } from '@/modules/catalog/infrastructure/in-memory-catalog.repository';

describe('DeleteProductUseCase', () => {
  async function seedProduct() {
    const repo = new InMemoryCatalogRepository();
    const cat = await new CreateCategoryUseCase(repo).execute({
      name: 'Acessórios',
      slug: 'acessorios',
    });
    const product = await new CreateProductUseCase(repo).execute({
      title: 'Boné Teste',
      slug: 'bone-teste',
      description: 'Boné em sarja',
      status: 'ACTIVE',
      categoryId: cat.id,
      defaultImages: [
        { url: '/uploads/products/bone-1.png', isPrimary: true, sortOrder: 0 },
      ],
      variants: [
        {
          sku: 'BONE-TESTE-01',
          priceCents: 6990,
          weightGrams: 150,
          heightCm: 12,
          widthCm: 20,
          lengthCm: 22,
          images: [{ url: '/uploads/products/bone-var.png', isPrimary: true, sortOrder: 0 }],
        },
      ],
    });
    return { repo, product };
  }

  it('exclui produto sem reservas ativas e retorna URLs de defaultImages e variants[].images', async () => {
    const { repo, product } = await seedProduct();
    const useCase = new DeleteProductUseCase(repo);

    const result = await useCase.execute(product.id);
    expect(result.deletedImageUrls).toEqual(
      expect.arrayContaining([
        '/uploads/products/bone-1.png',
        '/uploads/products/bone-var.png',
      ]),
    );
    expect(await repo.findAdminProductById(product.id)).toBeNull();
  });

  it('lança NOT_FOUND quando o produto não existe', async () => {
    const repo = new InMemoryCatalogRepository();
    const useCase = new DeleteProductUseCase(repo);

    await expect(useCase.execute('inexistente')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    } satisfies Partial<CatalogError>);
  });

  it('bloqueia exclusão com CONFLICT quando há reserva de estoque ACTIVE', async () => {
    const { repo, product } = await seedProduct();
    repo.setActiveReservationForProduct(product.id, true);
    const useCase = new DeleteProductUseCase(repo);

    await expect(useCase.execute(product.id)).rejects.toMatchObject({
      code: 'CONFLICT',
    } satisfies Partial<CatalogError>);
    expect(await repo.findAdminProductById(product.id)).not.toBeNull();
  });
});
