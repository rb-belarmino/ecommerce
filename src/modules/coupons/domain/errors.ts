export type CouponErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'COUPON_INVALID';

export class CouponError extends Error {
  public readonly code: CouponErrorCode;
  public readonly details?: unknown;

  constructor(code: CouponErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'CouponError';
    this.code = code;
    this.details = details;
  }
}
