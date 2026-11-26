import type { PrismaClient } from '@prisma/client';
import type { InventoryRepositoryPort } from '@/modules/inventory/ports/inventory-repository.port';
import type {
  CartVariantLookupPort,
  CartVariantSnapshot,
} from '../ports/cart-variant-lookup.port';

export class PrismaCartVariantLookupAdapter implements CartVariantLookupPort {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly inventoryRepository: InventoryRepositoryPort,
  ) {}

  async findVariantsByIds(variantIds: string[]): Promise<Record<string, CartVariantSnapshot>> {
    if (variantIds.length === 0) return {};

    const [variants, stockMap] = await Promise.all([
      this.prisma.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: {
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          product: {
            include: {
              images: {
                where: { variantId: null },
                orderBy: { sortOrder: 'asc' },
                take: 1,
              },
            },
          },
          attributeValues: {
            include: {
              attributeValue: { include: { attribute: true } },
            },
          },
        },
      }),
      this.inventoryRepository.getStockMapByVariantIds(variantIds),
    ]);

    const result: Record<string, CartVariantSnapshot> = {};
    for (const v of variants) {
      const stock = stockMap[v.id];
      const availableQuantity = stock?.available ?? 0;
      const isActive = v.isActive && v.product.status === 'ACTIVE';
      const attributesSummary = v.attributeValues
        .map((av) => `${av.attributeValue.attribute.name}: ${av.attributeValue.value}`)
        .join(' · ');

      const imageUrl = v.images[0]?.url ?? v.product.images[0]?.url ?? null;

      result[v.id] = {
        variantId: v.id,
        sku: v.sku,
        productTitle: v.product.title,
        productSlug: v.product.slug,
        attributesSummary,
        imageUrl,
        effectivePriceCents: v.promoPriceCents ?? v.priceCents,
        isAvailable: isActive && availableQuantity > 0,
        availableQuantity,
      };
    }

    return result;
  }
}
