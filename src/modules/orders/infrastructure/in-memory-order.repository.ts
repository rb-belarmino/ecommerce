import type { Order, OrderStatus } from '../domain/entities';
import { OrderError } from '../domain/errors';
import type {
  CreateOrderRepoInput,
  OrderRepositoryPort,
} from '../ports/order-repository.port';

export class InMemoryOrderRepository implements OrderRepositoryPort {
  private orders: Order[] = [];

  seed(orders: Order[]): void {
    this.orders = structuredClone(orders);
  }
  private seq = 1;

  async createOrderAtomically(input: CreateOrderRepoInput): Promise<Order> {
    const orderId = `ord_${this.seq++}`;
    const now = new Date();
    const order: Order = {
      id: orderId,
      orderNumber: input.orderNumber,
      userId: input.userId,
      guestAccessToken: input.guestAccessToken,
      guestName: input.guestName,
      guestEmail: input.guestEmail,
      guestPhone: input.guestPhone,
      status: 'PENDING_PAYMENT',
      subtotalCents: input.subtotalCents,
      shippingCents: input.shippingCents,
      discountCents: input.discountCents,
      totalCents: input.totalCents,
      couponCode: input.couponCode,
      shippingProvider: input.shippingProvider,
      shippingService: input.shippingService,
      shippingDeliveryDays: input.shippingDeliveryDays,
      trackingCode: null,
      shippingRecipientName: input.shippingRecipientName,
      shippingPostalCode: input.shippingPostalCode,
      shippingStreet: input.shippingStreet,
      shippingNumber: input.shippingNumber,
      shippingComplement: input.shippingComplement,
      shippingNeighborhood: input.shippingNeighborhood,
      shippingCity: input.shippingCity,
      shippingState: input.shippingState,
      items: input.items.map((item, idx) => ({
        id: `oi_${orderId}_${idx + 1}`,
        orderId,
        ...item,
      })),
      createdAt: now,
      updatedAt: now,
    };
    this.orders.push(order);
    return structuredClone(order);
  }

  async findByOrderNumber(orderNumber: string): Promise<Order | null> {
    const found = this.orders.find((o) => o.orderNumber === orderNumber);
    return found ? structuredClone(found) : null;
  }

  async listByUserId(userId: string): Promise<Order[]> {
    return this.orders
      .filter((o) => o.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((o) => structuredClone(o));
  }

  async updateStatus(
    orderNumber: string,
    toStatus: OrderStatus,
    trackingCode?: string | null,
  ): Promise<Order> {
    const order = this.orders.find((o) => o.orderNumber === orderNumber);
    if (!order) throw new OrderError('NOT_FOUND', `Pedido não encontrado: ${orderNumber}`);
    order.status = toStatus;
    if (trackingCode !== undefined) order.trackingCode = trackingCode;
    order.updatedAt = new Date();
    return structuredClone(order);
  }

  async linkOrderToUser(orderNumber: string, userId: string): Promise<Order> {
    const order = this.orders.find((o) => o.orderNumber === orderNumber);
    if (!order) throw new OrderError('NOT_FOUND', `Pedido não encontrado: ${orderNumber}`);
    order.userId = userId;
    order.updatedAt = new Date();
    return structuredClone(order);
  }

  async listAdminOrders(filter: {
    status?: Order['status'];
    search?: string;
    page: number;
    pageSize: number;
  }) {
    let items = [...this.orders];
    if (filter.status) {
      items = items.filter((o) => o.status === filter.status);
    }
    if (filter.search) {
      const q = filter.search.trim().toLowerCase();
      items = items.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.guestName.toLowerCase().includes(q) ||
          o.guestEmail.toLowerCase().includes(q),
      );
    }
    items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const total = items.length;
    const totalPages = Math.ceil(total / filter.pageSize);
    const start = (filter.page - 1) * filter.pageSize;
    return {
      items: structuredClone(items.slice(start, start + filter.pageSize)),
      total,
      page: filter.page,
      pageSize: filter.pageSize,
      totalPages,
    };
  }
}
