import type { AdminProductReviewItem, ProductReview } from '../domain/entities';

export interface CreateReviewRepoInput {
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
}

export interface ReviewRepositoryPort {
  create(input: CreateReviewRepoInput): Promise<ProductReview>;
  listApprovedByProductId(productId: string): Promise<ProductReview[]>;
  listAllForAdmin(filter?: { isApproved?: boolean }): Promise<AdminProductReviewItem[]>;
  setApproval(reviewId: string, isApproved: boolean): Promise<ProductReview>;
}
