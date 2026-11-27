import type { ProductReview } from '../domain/entities';
import { ReviewError } from '../domain/errors';
import { createReviewSchema } from '../domain/validators';
import type { ReviewRepositoryPort } from '../ports/review-repository.port';
import type {
  ReviewProductLookupPort,
  ReviewUserLookupPort,
  VerifiedPurchasePort,
} from '../ports/verified-purchase.port';

export class CreateReviewUseCase {
  constructor(
    private readonly repository: ReviewRepositoryPort,
    private readonly productLookup: ReviewProductLookupPort,
    private readonly userLookup: ReviewUserLookupPort,
    private readonly verifiedPurchase: VerifiedPurchasePort,
  ) {}

  async execute(input: {
    productSlug: string;
    userId: string;
    rawBody: unknown;
  }): Promise<ProductReview> {
    const parsed = createReviewSchema.parse(input.rawBody);
    const product = await this.productLookup.findActiveProductBySlug(input.productSlug);
    if (!product) {
      throw new ReviewError('NOT_FOUND', 'Produto não encontrado.');
    }

    const authorName = (await this.userLookup.findUserNameById(input.userId)) ?? 'Cliente';
    const isVerifiedPurchase = await this.verifiedPurchase.hasVerifiedPurchase(
      input.userId,
      product.id,
    );

    return this.repository.create({
      productId: product.id,
      userId: input.userId,
      authorName,
      rating: parsed.rating,
      title: parsed.title ?? null,
      comment: parsed.comment,
      isVerifiedPurchase,
    });
  }
}
