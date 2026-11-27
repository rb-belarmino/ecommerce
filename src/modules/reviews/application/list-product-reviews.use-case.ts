import type { ProductRatingSummary } from '../domain/entities';
import { ReviewError } from '../domain/errors';
import type { ReviewRepositoryPort } from '../ports/review-repository.port';
import type { ReviewProductLookupPort } from '../ports/verified-purchase.port';

export class ListProductReviewsUseCase {
  constructor(
    private readonly repository: ReviewRepositoryPort,
    private readonly productLookup: ReviewProductLookupPort,
  ) {}

  async execute(productSlug: string): Promise<ProductRatingSummary> {
    const product = await this.productLookup.findActiveProductBySlug(productSlug);
    if (!product) {
      throw new ReviewError('NOT_FOUND', 'Produto não encontrado.');
    }

    const reviews = await this.repository.listApprovedByProductId(product.id);
    const totalReviews = reviews.length;
    const averageRating =
      totalReviews === 0
        ? 0
        : Number(
            (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1),
          );

    return {
      averageRating,
      totalReviews,
      reviews,
    };
  }
}
