import crypto from 'node:crypto';
import path from 'node:path';
import { del, put } from '@vercel/blob';
import type {
  ImageStoragePort,
  UploadedImageResult,
  UploadImageInput,
} from '../ports/image-storage.port';

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
};

function resolveExtension(fileName: string, mimeType: string): string {
  const fromMime = MIME_TO_EXT[mimeType];
  if (fromMime) return fromMime;
  const ext = path.extname(fileName).replace('.', '').toLowerCase();
  return ext || 'bin';
}

function isVercelBlobUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.endsWith('.public.blob.vercel-storage.com')
    );
  } catch {
    return false;
  }
}

export class VercelBlobStorageAdapter implements ImageStoragePort {
  async upload(input: UploadImageInput): Promise<UploadedImageResult> {
    const ext = resolveExtension(input.fileName, input.mimeType);
    const pathname = `products/${crypto.randomUUID()}.${ext}`;
    const blob = await put(pathname, Buffer.from(input.bytes), {
      access: 'public',
      contentType: input.mimeType,
    });
    return { url: blob.url };
  }

  async delete(url: string): Promise<void> {
    if (!isVercelBlobUrl(url)) {
      return;
    }
    try {
      await del(url);
    } catch {
      // Best-effort cleanup: ignore missing blobs or storage errors
    }
  }
}
