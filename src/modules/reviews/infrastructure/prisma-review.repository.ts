import { Prisma, type PrismaClient } from '@prisma/client';
import type { AdminProductReviewItem, ProductReview } from '../domain/entities';
import { ReviewError } from '../domain/errors';
import type { CreateReviewRepoInput, ReviewRepositoryPort } from '../ports/review-repository.port';

export class PrismaReviewRepository implements ReviewRepositoryPort {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateReviewRepoInput): Promise<ProductReview> {
    try {
      return await this.prisma.productReview.create({
        data: {
          productId: input.productId,
          userId: input.userId,
          authorName: input.authorName,
          rating: input.rating,
          title: input.title,
          comment: input.comment,
          isVerifiedPurchase: input.isVerifiedPurchase,
          isApproved: true,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ReviewError('CONFLICT', 'Você já enviou uma avaliação para este produto.');
      }
      throw error;
    }
  }

  async listApprovedByProductId(productId: string): Promise<ProductReview[]> {
    return this.prisma.productReview.findMany({
      where: { productId, isApproved: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listAllForAdmin(filter?: { isApproved?: boolean }): Promise<AdminProductReviewItem[]> {
    const rows = await this.prisma.productReview.findMany({
      where: filter?.isApproved !== undefined ? { isApproved: filter.isApproved } : undefined,
      include: {
        product: { select: { title: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => ({
      id: row.id,
      productId: row.productId,
      userId: row.userId,
      authorName: row.authorName,
      rating: row.rating,
      title: row.title,
      comment: row.comment,
      isVerifiedPurchase: row.isVerifiedPurchase,
      isApproved: row.isApproved,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      productTitle: row.product.title,
      productSlug: row.product.slug,
    }));
  }

  async setApproval(reviewId: string, isApproved: boolean): Promise<ProductReview> {
    const existing = await this.prisma.productReview.findUnique({ where: { id: reviewId } });
    if (!existing) {
      throw new ReviewError('NOT_FOUND', 'Avaliação não encontrada.');
    }
    return this.prisma.productReview.update({
      where: { id: reviewId },
      data: { isApproved },
    });
  }
}
