import type { Product } from '../domain/entities';
import { CatalogError } from '../domain/errors';
import type { CatalogRepositoryPort } from '../ports/catalog-repository.port';

export class GetAdminProductUseCase {
  constructor(private readonly repository: CatalogRepositoryPort) {}

  async execute(productId: string): Promise<Product> {
    const product = await this.repository.findAdminProductById(productId);
    if (!product) {
      throw new CatalogError('NOT_FOUND', `Produto não encontrado: ${productId}`);
    }
    return product;
  }
}
