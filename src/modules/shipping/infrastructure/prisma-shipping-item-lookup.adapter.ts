import type { PrismaClient } from '@prisma/client';
import type {
  ShippingItemLookupPort,
  VariantShippingMetrics,
} from '../ports/shipping-item-lookup.port';

export class PrismaShippingItemLookupAdapter implements ShippingItemLookupPort {
  constructor(private readonly prisma: PrismaClient) {}

  async findVariantsDimensions(
    variantIds: string[],
  ): Promise<Record<string, VariantShippingMetrics>> {
    if (variantIds.length === 0) return {};
    const rows = await this.prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
      select: {
        id: true,
        weightGrams: true,
        heightCm: true,
        widthCm: true,
        lengthCm: true,
      },
    });

    const out: Record<string, VariantShippingMetrics> = {};
    for (const r of rows) {
      out[r.id] = {
        variantId: r.id,
        weightGrams: r.weightGrams,
        heightCm: r.heightCm,
        widthCm: r.widthCm,
        lengthCm: r.lengthCm,
      };
    }
    return out;
  }
}
