export type InventoryErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'INSUFFICIENT_STOCK'
  | 'CONFLICT';

export class InventoryError extends Error {
  public readonly code: InventoryErrorCode;
  public readonly details?: unknown;

  constructor(code: InventoryErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'InventoryError';
    this.code = code;
    this.details = details;
  }
}
