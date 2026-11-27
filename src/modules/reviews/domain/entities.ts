export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminProductReviewItem extends ProductReview {
  productTitle: string;
  productSlug: string;
}

export interface ProductRatingSummary {
  averageRating: number;
  totalReviews: number;
  reviews: ProductReview[];
}
