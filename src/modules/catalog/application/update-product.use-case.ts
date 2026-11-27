import type { Product } from '../domain/entities';
import type { CatalogRepositoryPort, UpdateProductInput } from '../ports/catalog-repository.port';

export class UpdateProductUseCase {
  constructor(private readonly repository: CatalogRepositoryPort) {}

  async execute(productId: string, input: UpdateProductInput): Promise<Product> {
    return this.repository.updateProduct(productId, input);
  }
}
