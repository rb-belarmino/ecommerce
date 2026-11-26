export type CustomerErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT';

export class CustomerError extends Error {
  public readonly code: CustomerErrorCode;
  public readonly details?: unknown;

  constructor(code: CustomerErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'CustomerError';
    this.code = code;
    this.details = details;
  }
}
