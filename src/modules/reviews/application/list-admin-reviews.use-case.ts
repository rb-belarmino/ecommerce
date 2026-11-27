import type { AdminProductReviewItem } from '../domain/entities';
import type { ReviewRepositoryPort } from '../ports/review-repository.port';

export class ListAdminReviewsUseCase {
  constructor(private readonly repository: ReviewRepositoryPort) {}

  async execute(filter?: { isApproved?: boolean }): Promise<AdminProductReviewItem[]> {
    return this.repository.listAllForAdmin(filter);
  }
}
