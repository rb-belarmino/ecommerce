export type ShippingErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'SHIPPING_UNAVAILABLE';

export class ShippingError extends Error {
  public readonly code: ShippingErrorCode;
  public readonly details?: unknown;

  constructor(code: ShippingErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'ShippingError';
    this.code = code;
    this.details = details;
  }
}
