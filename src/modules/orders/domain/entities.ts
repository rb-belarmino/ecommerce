export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PREPARING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';

export interface OrderItemSnapshot {
  id: string;
  orderId: string;
  variantId: string;
  sku: string;
  productTitle: string;
  attributesSummary: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  guestAccessToken: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string | null;
  status: OrderStatus;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  couponCode: string | null;
  shippingProvider: string;
  shippingService: string;
  shippingDeliveryDays: number;
  trackingCode: string | null;
  shippingRecipientName: string;
  shippingPostalCode: string;
  shippingStreet: string;
  shippingNumber: string;
  shippingComplement: string | null;
  shippingNeighborhood: string;
  shippingCity: string;
  shippingState: string;
  items: OrderItemSnapshot[];
  createdAt: Date;
  updatedAt: Date;
}
