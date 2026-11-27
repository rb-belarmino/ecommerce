export interface VerifiedPurchasePort {
  hasVerifiedPurchase(userId: string, productId: string): Promise<boolean>;
}

export interface ReviewProductLookupPort {
  findActiveProductBySlug(slug: string): Promise<{ id: string; title: string } | null>;
}

export interface ReviewUserLookupPort {
  findUserNameById(userId: string): Promise<string | null>;
}
