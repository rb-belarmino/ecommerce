import type { ProductReview } from '../domain/entities';
import { moderateReviewSchema } from '../domain/validators';
import type { ReviewRepositoryPort } from '../ports/review-repository.port';

export class ModerateReviewUseCase {
  constructor(private readonly repository: ReviewRepositoryPort) {}

  async execute(reviewId: string, rawBody: unknown): Promise<ProductReview> {
    const parsed = moderateReviewSchema.parse(rawBody);
    return this.repository.setApproval(reviewId, parsed.isApproved);
  }
}
