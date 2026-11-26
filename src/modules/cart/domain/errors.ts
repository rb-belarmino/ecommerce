export type CartErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'INSUFFICIENT_STOCK';

export class CartError extends Error {
  public readonly code: CartErrorCode;
  public readonly details?: unknown;

  constructor(code: CartErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'CartError';
    this.code = code;
    this.details = details;
  }
}
