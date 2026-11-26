export type CartStatus = 'ACTIVE' | 'CONVERTED' | 'MERGED';
export type CartItemStatus = 'AVAILABLE' | 'EXCEEDS_STOCK' | 'UNAVAILABLE';

export interface StoredCartItem {
  variantId: string;
  quantity: number;
}

export interface StoredCart {
  id: string;
  sessionToken: string | null;
  customerId: string | null;
  status: CartStatus;
  items: StoredCartItem[];
}

export interface HydratedCartItem {
  variantId: string;
  sku: string;
  productTitle: string;
  productSlug: string;
  attributesSummary: string;
  imageUrl: string | null;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  availableQuantity: number;
  status: CartItemStatus;
}

export interface CartSummary {
  id: string | null;
  items: HydratedCartItem[];
  totalItems: number;
  subtotalCents: number;
  hasUnavailableItems: boolean;
  canCheckout: boolean;
}
