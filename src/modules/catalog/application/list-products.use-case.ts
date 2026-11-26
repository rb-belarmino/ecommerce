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
    const allVariants = result.items.flatMap((p) => p.variants);

    const detailsMap = this.availability.getAvailabilityDetails
      ? await this.availability.getAvailabilityDetails(allVariants)
      : Object.fromEntries(
          await Promise.all(
            allVariants.map(async (v) => [
              v.id,
              {
                isAvailable: await this.availability.isVariantAvailable(v),
                availableQuantity: null,
                isLowStock: false,
              },
            ]),
          ),
        );

    const items: ProductCardDTO[] = result.items.map((product) => {
      const availableIds = new Set(
        product.variants
          .filter((v) => detailsMap[v.id]?.isAvailable)
          .map((v) => v.id),
      );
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
    });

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
