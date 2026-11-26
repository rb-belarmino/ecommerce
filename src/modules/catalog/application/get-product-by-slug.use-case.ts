import type { ProductImage } from '../domain/entities';
import { CatalogError } from '../domain/errors';
import {
  computePriceSummary,
  extractProductAttributes,
  getAutoSelectVariantId,
  getEffectivePriceCents,
  resolveProductImages,
  type PriceSummary,
  type ProductAttributeGroup,
} from '../domain/variant-matrix';
import type { CatalogRepositoryPort } from '../ports/catalog-repository.port';
import type { VariantAvailabilityPort } from '../ports/variant-availability.port';

export interface ProductDetailDTO {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: { id: string; name: string; slug: string };
  isAvailable: boolean;
  autoSelectVariantId: string | null;
  priceSummary: PriceSummary;
  defaultImages: ProductImage[];
  attributes: ProductAttributeGroup[];
  variants: Array<{
    id: string;
    sku: string;
    priceCents: number;
    promoPriceCents: number | null;
    effectivePriceCents: number;
    isAvailable: boolean;
    availableQuantity: number | null;
    isLowStock: boolean;
    attributeValueIds: string[];
    images: ProductImage[];
  }>;
}

export class GetProductBySlugUseCase {
  constructor(
    private readonly repository: CatalogRepositoryPort,
    private readonly availability: VariantAvailabilityPort,
  ) {}

  async execute(slug: string): Promise<ProductDetailDTO> {
    const product = await this.repository.findActiveProductBySlug(slug);
    if (!product) {
      throw new CatalogError('NOT_FOUND', `Produto não encontrado: ${slug}`);
    }

    const detailsMap = this.availability.getAvailabilityDetails
      ? await this.availability.getAvailabilityDetails(product.variants)
      : Object.fromEntries(
          await Promise.all(
            product.variants.map(async (v) => [
              v.id,
              {
                isAvailable: await this.availability.isVariantAvailable(v),
                availableQuantity: null,
                isLowStock: false,
              },
            ]),
          ),
        );

    const availableIds = new Set(
      product.variants.filter((v) => detailsMap[v.id]?.isAvailable).map((v) => v.id),
    );
    const isAvailFn = (v: (typeof product.variants)[number]) => availableIds.has(v.id);

    const priceSummary = computePriceSummary(product.variants, isAvailFn);
    const autoSelectVariantId = getAutoSelectVariantId(product, isAvailFn);

    return {
      id: product.id,
      title: product.title,
      slug: product.slug,
      description: product.description,
      category: product.category,
      isAvailable: availableIds.size > 0,
      autoSelectVariantId,
      priceSummary,
      defaultImages: resolveProductImages(product, null),
      attributes: extractProductAttributes(product),
      variants: product.variants.map((variant) => {
        const detail = detailsMap[variant.id] ?? {
          isAvailable: false,
          availableQuantity: null,
          isLowStock: false,
        };
        return {
          id: variant.id,
          sku: variant.sku,
          priceCents: variant.priceCents,
          promoPriceCents: variant.promoPriceCents,
          effectivePriceCents: getEffectivePriceCents(variant),
          isAvailable: detail.isAvailable,
          availableQuantity: detail.availableQuantity,
          isLowStock: detail.isLowStock,
          attributeValueIds: variant.attributeValues.map((av) => av.valueId),
          images: resolveProductImages(product, variant),
        };
      }),
    };
  }
}
