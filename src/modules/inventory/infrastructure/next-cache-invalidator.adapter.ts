import { revalidateTag } from 'next/cache';
import type { CatalogCacheInvalidatorPort } from '../ports/cache-invalidator.port';

export class NextCacheInvalidatorAdapter implements CatalogCacheInvalidatorPort {
  invalidateCatalog(): void {
    revalidateTag('catalog');
  }
}
