import type { OrderStatus } from './entities';
import { OrderError } from './errors';

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ['PAID', 'CANCELLED'],
  PAID: ['PREPARING', 'REFUNDED'],
  PREPARING: ['SHIPPED', 'CANCELLED', 'REFUNDED'],
  SHIPPED: ['DELIVERED', 'REFUNDED'],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

export function assertOrderTransition(from: OrderStatus, to: OrderStatus): void {
  if (from === to) return;
  const allowed = ALLOWED_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new OrderError(
      'CONFLICT',
      `Transição de status inválida: ${from} → ${to}.`,
    );
  }
}

export function getStockActionForTransition(
  from: OrderStatus,
  to: OrderStatus,
): 'CONFIRM' | 'RELEASE' | 'REFUND' | null {
  if (from === to) return null;
  if (from === 'PENDING_PAYMENT' && to === 'PAID') return 'CONFIRM';
  if (from === 'PENDING_PAYMENT' && to === 'CANCELLED') return 'RELEASE';
  if (
    (from === 'PAID' || from === 'PREPARING' || from === 'SHIPPED') &&
    (to === 'CANCELLED' || to === 'REFUNDED')
  ) {
    return 'REFUND';
  }
  return null;
}
