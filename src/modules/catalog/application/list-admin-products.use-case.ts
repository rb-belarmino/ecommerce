import type { Product } from '../domain/entities';
import type {
  CatalogRepositoryPort,
  ListAdminProductsFilter,
  PaginatedResult,
} from '../ports/catalog-repository.port';

export class ListAdminProductsUseCase {
  constructor(private readonly repository: CatalogRepositoryPort) {}

  async execute(filter: ListAdminProductsFilter): Promise<PaginatedResult<Product>> {
    return this.repository.listAdminProducts(filter);
  }
}
