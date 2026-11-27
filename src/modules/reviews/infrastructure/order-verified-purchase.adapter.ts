import type { PrismaClient } from '@prisma/client';
import type {
  ReviewProductLookupPort,
  ReviewUserLookupPort,
  VerifiedPurchasePort,
} from '../ports/verified-purchase.port';

export class OrderModuleVerifiedPurchaseAdapter
  implements VerifiedPurchasePort, ReviewProductLookupPort, ReviewUserLookupPort
{
  constructor(private readonly prisma: PrismaClient) {}

  async hasVerifiedPurchase(userId: string, productId: string): Promise<boolean> {
    const variants = await this.prisma.productVariant.findMany({
      where: { productId },
      select: { id: true },
    });
    const variantIds = variants.map((v) => v.id);
    if (variantIds.length === 0) return false;

    const count = await this.prisma.order.count({
      where: {
        userId,
        status: { in: ['PAID', 'PREPARING', 'SHIPPED', 'DELIVERED'] },
        items: {
          some: {
            variantId: { in: variantIds },
          },
        },
      },
    });
    return count > 0;
  }

  async findActiveProductBySlug(slug: string): Promise<{ id: string; title: string } | null> {
    return this.prisma.product.findFirst({
      where: { slug, status: 'ACTIVE' },
      select: { id: true, title: true },
    });
  }

  async findUserNameById(userId: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { name: true },
    });
    return user?.name ?? null;
  }
}
