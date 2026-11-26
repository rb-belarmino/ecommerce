import type { Category } from '../domain/entities';
import { createCategorySchema } from '../domain/validators';
import type { CatalogRepositoryPort } from '../ports/catalog-repository.port';

export class CreateCategoryUseCase {
  constructor(private readonly repository: CatalogRepositoryPort) {}

  async execute(rawInput: unknown): Promise<Category> {
    const input = createCategorySchema.parse(rawInput);
    return this.repository.createCategory(input);
  }
}
