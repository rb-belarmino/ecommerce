import type {
  StockItem,
  StockMovement,
  StockMovementType,
  StockReservation,
  StockReservationItem,
} from '../domain/entities';

export interface AdjustStockRepoInput {
  variantId: string;
  type: Extract<StockMovementType, 'INBOUND' | 'OUTBOUND' | 'ADJUSTMENT'>;
  quantityDelta: number;
  reason: string;
  lowStockThreshold?: number | null;
}

export interface StockMutationResult<T> {
  data: T;
  crossedAvailabilityVariantIds: string[];
}

export interface InventoryRepositoryPort {
  getStockByVariantId(variantId: string): Promise<{
    stock: StockItem;
    movements: StockMovement[];
  }>;
  getStockMapByVariantIds(variantIds: string[]): Promise<Record<string, StockItem>>;
  adjustStock(input: AdjustStockRepoInput): Promise<StockMutationResult<StockItem>>;
  reserveStock(input: {
    referenceId: string;
    items: StockReservationItem[];
    expiresAt: Date;
  }): Promise<StockMutationResult<{ reservation: StockReservation; created: boolean }>>;
  confirmReservation(referenceId: string): Promise<StockMutationResult<StockReservation>>;
  releaseReservation(referenceId: string): Promise<StockMutationResult<StockReservation>>;
  refundReservation(
    referenceId: string,
    reason?: string,
  ): Promise<StockMutationResult<StockReservation>>;
  expireStaleReservations(): Promise<StockMutationResult<number>>;
}
