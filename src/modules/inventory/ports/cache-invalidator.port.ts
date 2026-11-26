export interface CatalogCacheInvalidatorPort {
  invalidateCatalog(): Promise<void> | void;
}
