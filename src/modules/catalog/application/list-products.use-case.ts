import type { Attribute, Category, ProductImage } from '../domain/entities';
import { computePriceSummary, resolveProductImages, type PriceSummary } from '../domain/variant-matrix';
import type {
  CatalogRepositoryPort,
  ListProductsFilter,
  PaginatedResult,
} from '../ports/catalog-repository.port';
import type { VariantAvailabilityPort } from '../ports/variant-availability.port';

export interface ProductCardDTO {
  id: string;
  title: string;
  slug: string;
  category: { id: string; name: string; slug: string };
  primaryImage: ProductImage | null;
  isAvailable: boolean;
  priceSummary: PriceSummary;
}

export class ListProductsUseCase {
  constructor(
    private readonly repository: CatalogRepositoryPort,
    private readonly availability: VariantAvailabilityPort,
  ) {}

  async execute(filter: ListProductsFilter): Promise<PaginatedResult<ProductCardDTO>> {
    const result = await this.repository.listActiveProducts(filter);

    const items: ProductCardDTO[] = await Promise.all(
      result.items.map(async (product) => {
        const availPairs = await Promise.all(
          product.variants.map(async (v) => ({
            id: v.id,
            ok: await this.availability.isVariantAvailable(v),
          })),
        );
        const availableIds = new Set(availPairs.filter((p) => p.ok).map((p) => p.id));
        const isAvailFn = (v: (typeof product.variants)[number]) => availableIds.has(v.id);

        const images = resolveProductImages(product, null);
        const primaryImage = images.find((i) => i.isPrimary) ?? images[0] ?? null;
        const priceSummary = computePriceSummary(product.variants, isAvailFn);

        return {
          id: product.id,
          title: product.title,
          slug: product.slug,
          category: product.category,
          primaryImage,
          isAvailable: availableIds.size > 0,
          priceSummary,
        };
      }),
    );

    return { ...result, items };
  }
}

export class ListCategoriesUseCase {
  constructor(private readonly repository: CatalogRepositoryPort) {}

  async execute(): Promise<Category[]> {
    return this.repository.listActiveCategories();
  }
}

export class ListAttributesUseCase {
  constructor(private readonly repository: CatalogRepositoryPort) {}

  async execute(): Promise<Attribute[]> {
    return this.repository.listAttributes();
  }
}
