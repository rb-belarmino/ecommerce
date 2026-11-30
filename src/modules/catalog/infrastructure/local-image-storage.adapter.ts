import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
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

const LOCAL_UPLOAD_PREFIX = '/uploads/products/';

function resolveExtension(fileName: string, mimeType: string): string {
  const fromMime = MIME_TO_EXT[mimeType];
  if (fromMime) return fromMime;
  const ext = path.extname(fileName).replace('.', '').toLowerCase();
  return ext || 'bin';
}

export class LocalImageStorageAdapter implements ImageStoragePort {
  private readonly baseDir: string;

  constructor(baseDir = path.join(process.cwd(), 'public', 'uploads', 'products')) {
    this.baseDir = baseDir;
  }

  async upload(input: UploadImageInput): Promise<UploadedImageResult> {
    const ext = resolveExtension(input.fileName, input.mimeType);
    const filename = `${crypto.randomUUID()}.${ext}`;
    await fs.mkdir(this.baseDir, { recursive: true });
    await fs.writeFile(path.join(this.baseDir, filename), input.bytes);
    return { url: `${LOCAL_UPLOAD_PREFIX}${filename}` };
  }

  async delete(url: string): Promise<void> {
    if (!url.startsWith(LOCAL_UPLOAD_PREFIX)) {
      return;
    }
    const relativeName = path.basename(url.slice(LOCAL_UPLOAD_PREFIX.length));
    if (!relativeName || relativeName.includes('..')) {
      return;
    }
    try {
      await fs.unlink(path.join(this.baseDir, relativeName));
    } catch {
      // Best-effort cleanup: ignore missing files or filesystem errors
    }
  }
}
