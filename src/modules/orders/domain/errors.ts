export type OrderErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INSUFFICIENT_STOCK';

export class OrderError extends Error {
  public readonly code: OrderErrorCode;
  public readonly details?: unknown;

  constructor(code: OrderErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'OrderError';
    this.code = code;
    this.details = details;
  }
}
