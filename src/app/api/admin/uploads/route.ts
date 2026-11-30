import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { createImageStorage } from '@/modules/catalog/infrastructure/image-storage-factory';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (below Vercel's 4.5 MB serverless limit)

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Envie um arquivo no campo "file".' },
        { status: 400 },
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Formato não suportado. Use JPEG, PNG, WebP ou SVG.' },
        { status: 400 },
      );
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'O arquivo deve ter entre 1 byte e 4 MB.' },
        { status: 400 },
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const storage = createImageStorage();
    const result = await storage.upload({
      fileName: file.name || 'image',
      mimeType: file.type,
      bytes,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
