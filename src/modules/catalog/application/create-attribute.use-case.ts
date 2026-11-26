import type { Attribute } from '../domain/entities';
import { createAttributeSchema } from '../domain/validators';
import type { CatalogRepositoryPort } from '../ports/catalog-repository.port';

export class CreateAttributeUseCase {
  constructor(private readonly repository: CatalogRepositoryPort) {}

  async execute(rawInput: unknown): Promise<Attribute> {
    const input = createAttributeSchema.parse(rawInput);
    return this.repository.createAttribute(input);
  }
}
