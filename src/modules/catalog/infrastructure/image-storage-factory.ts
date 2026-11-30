import type { ImageStoragePort } from '../ports/image-storage.port';
import { LocalImageStorageAdapter } from './local-image-storage.adapter';
import { VercelBlobStorageAdapter } from './vercel-blob-image-storage.adapter';

export function createImageStorage(): ImageStoragePort {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return new VercelBlobStorageAdapter();
  }
  return new LocalImageStorageAdapter();
}

/**
 * Best-effort cleanup of managed image URLs (Vercel Blob or local /uploads/products/).
 * External URLs and static /images/ assets are ignored by each adapter.
 */
export async function cleanupManagedImages(urls: string[]): Promise<void> {
  if (urls.length === 0) return;
  const storage = createImageStorage();
  await Promise.allSettled(urls.map((url) => storage.delete(url)));
}
