import type { AdminProductReviewItem, ProductReview } from '../domain/entities';
import { ReviewError } from '../domain/errors';
import type { CreateReviewRepoInput, ReviewRepositoryPort } from '../ports/review-repository.port';

export class InMemoryReviewRepository implements ReviewRepositoryPort {
  private reviews: ProductReview[] = [];
  private seq = 1;
  private productTitles = new Map<string, { title: string; slug: string }>();

  registerProductMeta(productId: string, title: string, slug: string): void {
    this.productTitles.set(productId, { title, slug });
  }

  async create(input: CreateReviewRepoInput): Promise<ProductReview> {
    if (this.reviews.some((r) => r.productId === input.productId && r.userId === input.userId)) {
      throw new ReviewError('CONFLICT', 'Você já enviou uma avaliação para este produto.');
    }
    const now = new Date();
    const review: ProductReview = {
      id: `rev_${this.seq++}`,
      productId: input.productId,
      userId: input.userId,
      authorName: input.authorName,
      rating: input.rating,
      title: input.title,
      comment: input.comment,
      isVerifiedPurchase: input.isVerifiedPurchase,
      isApproved: true,
      createdAt: now,
      updatedAt: now,
    };
    this.reviews.unshift(review);
    return structuredClone(review);
  }

  async listApprovedByProductId(productId: string): Promise<ProductReview[]> {
    return structuredClone(
      this.reviews
        .filter((r) => r.productId === productId && r.isApproved)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    );
  }

  async listAllForAdmin(filter?: { isApproved?: boolean }): Promise<AdminProductReviewItem[]> {
    return this.reviews
      .filter((r) => (filter?.isApproved === undefined ? true : r.isApproved === filter.isApproved))
      .map((r) => {
        const meta = this.productTitles.get(r.productId) ?? {
          title: 'Produto',
          slug: 'produto',
        };
        return {
          ...structuredClone(r),
          productTitle: meta.title,
          productSlug: meta.slug,
        };
      });
  }

  async setApproval(reviewId: string, isApproved: boolean): Promise<ProductReview> {
    const idx = this.reviews.findIndex((r) => r.id === reviewId);
    if (idx === -1) {
      throw new ReviewError('NOT_FOUND', 'Avaliação não encontrada.');
    }
    this.reviews[idx] = {
      ...this.reviews[idx],
      isApproved,
      updatedAt: new Date(),
    };
    return structuredClone(this.reviews[idx]);
  }
}
