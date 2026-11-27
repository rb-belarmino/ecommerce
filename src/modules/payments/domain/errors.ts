export type PaymentErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'GATEWAY_ERROR';

export class PaymentError extends Error {
  public readonly code: PaymentErrorCode;
  public readonly details?: unknown;

  constructor(code: PaymentErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'PaymentError';
    this.code = code;
    this.details = details;
  }
}
