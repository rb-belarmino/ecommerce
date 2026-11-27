import type { Order, OrderStatus } from '../domain/entities';

export interface CreateOrderRepoInput {
  orderNumber: string;
  userId: string | null;
  guestAccessToken: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string | null;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  couponCode: string | null;
  shippingProvider: string;
  shippingService: string;
  shippingDeliveryDays: number;
  shippingRecipientName: string;
  shippingPostalCode: string;
  shippingStreet: string;
  shippingNumber: string;
  shippingComplement: string | null;
  shippingNeighborhood: string;
  shippingCity: string;
  shippingState: string;
  items: Array<{
    variantId: string;
    sku: string;
    productTitle: string;
    attributesSummary: string;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }>;
  cartIdToConvert: string;
}

export interface ListAdminOrdersFilter {
  status?: OrderStatus;
  search?: string;
  page: number;
  pageSize: number;
}

export interface ListAdminOrdersResult {
  items: Order[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface OrderRepositoryPort {
  createOrderAtomically(input: CreateOrderRepoInput): Promise<Order>;
  findByOrderNumber(orderNumber: string): Promise<Order | null>;
  listByUserId(userId: string): Promise<Order[]>;
  listAdminOrders(filter: ListAdminOrdersFilter): Promise<ListAdminOrdersResult>;
  updateStatus(
    orderNumber: string,
    toStatus: OrderStatus,
    trackingCode?: string | null,
  ): Promise<Order>;
  linkOrderToUser(orderNumber: string, userId: string): Promise<Order>;
}
