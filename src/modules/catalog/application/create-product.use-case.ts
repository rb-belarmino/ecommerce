import type { Product } from '../domain/entities';
import { CatalogError } from '../domain/errors';
import { createProductSchema } from '../domain/validators';
import { buildCombinationKey } from '../domain/variant-matrix';
import type { CatalogRepositoryPort } from '../ports/catalog-repository.port';

export class CreateProductUseCase {
  constructor(private readonly repository: CatalogRepositoryPort) {}

  async execute(rawInput: unknown): Promise<Product> {
    const parsed = createProductSchema.parse(rawInput);

    const seenKeys = new Set<string>();
    const seenSkus = new Set<string>();

    const variantsWithKeys = parsed.variants.map((v) => {
      if (seenSkus.has(v.sku)) {
        throw new CatalogError('CONFLICT', `SKU duplicado na requisição: ${v.sku}`);
      }
      seenSkus.add(v.sku);

      const combinationKey = buildCombinationKey(v.attributeValueIds);
      if (seenKeys.has(combinationKey)) {
        throw new CatalogError(
          'CONFLICT',
          `Combinação de atributos duplicada no mesmo produto: ${combinationKey}`,
        );
      }
      seenKeys.add(combinationKey);

      return {
        ...v,
        combinationKey,
      };
    });

    return this.repository.createProduct({
      title: parsed.title,
      slug: parsed.slug,
      description: parsed.description,
      status: parsed.status,
      categoryId: parsed.categoryId,
      defaultImages: parsed.defaultImages,
      variants: variantsWithKeys,
    });
  }
}
