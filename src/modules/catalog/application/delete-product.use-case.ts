import { CatalogError } from '../domain/errors';
import type { CatalogRepositoryPort } from '../ports/catalog-repository.port';

export interface DeleteProductResult {
  deletedImageUrls: string[];
}

export class DeleteProductUseCase {
  constructor(private readonly repository: CatalogRepositoryPort) {}

  async execute(productId: string): Promise<DeleteProductResult> {
    const product = await this.repository.findAdminProductById(productId);
    if (!product) {
      throw new CatalogError('NOT_FOUND', `Produto não encontrado: ${productId}`);
    }

    const hasActiveReservation = await this.repository.hasActiveStockReservation(productId);
    if (hasActiveReservation) {
      throw new CatalogError(
        'CONFLICT',
        'Não é possível excluir um produto com reservas de estoque ativas. Arquive o produto (ARCHIVED) em vez de excluir.',
      );
    }

    const urls = new Set<string>();
    for (const img of product.defaultImages) {
      urls.add(img.url);
    }
    for (const variant of product.variants) {
      for (const img of variant.images) {
        urls.add(img.url);
      }
    }

    await this.repository.deleteProduct(productId);

    return {
      deletedImageUrls: Array.from(urls),
    };
  }
}
