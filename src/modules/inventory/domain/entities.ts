export type ReservationStatus = 'ACTIVE' | 'CONFIRMED' | 'RELEASED' | 'EXPIRED';

export type StockMovementType =
  | 'INBOUND'
  | 'OUTBOUND'
  | 'ADJUSTMENT'
  | 'RESERVE'
  | 'RELEASE'
  | 'CONFIRM'
  | 'REFUND';

export interface StockItem {
  id: string;
  variantId: string;
  onHand: number;
  reserved: number;
  available: number;
  lowStockThreshold: number | null;
  isLowStock: boolean;
  updatedAt: Date;
}

export interface StockReservationItem {
  variantId: string;
  quantity: number;
}

export interface StockReservation {
  id: string;
  referenceId: string;
  status: ReservationStatus;
  expiresAt: Date;
  items: StockReservationItem[];
  createdAt: Date;
}

export interface StockMovement {
  id: string;
  variantId: string;
  type: StockMovementType;
  quantityDelta: number;
  balanceAfter: number;
  reason: string;
  referenceId: string | null;
  createdAt: Date;
}

export function computeStockDerived(
  onHand: number,
  reserved: number,
  lowStockThreshold: number | null,
): { available: number; isLowStock: boolean } {
  const available = Math.max(0, onHand - reserved);
  const isLowStock =
    lowStockThreshold !== null && available > 0 && available <= lowStockThreshold;
  return { available, isLowStock };
}
