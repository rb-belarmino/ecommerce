export type CatalogErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'ATTRIBUTE_VALUE_IN_USE';

export class CatalogError extends Error {
  public readonly code: CatalogErrorCode;
  public readonly details?: unknown;

  constructor(code: CatalogErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'CatalogError';
    this.code = code;
    this.details = details;
  }
}
