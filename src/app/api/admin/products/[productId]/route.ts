import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { adminProductUpdateSchema } from '@/modules/admin/domain/validators';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { DeleteProductUseCase } from '@/modules/catalog/application/delete-product.use-case';
import { GetAdminProductUseCase } from '@/modules/catalog/application/get-admin-product.use-case';
import { UpdateProductUseCase } from '@/modules/catalog/application/update-product.use-case';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';
import { cleanupManagedImages } from '@/modules/catalog/infrastructure/image-storage-factory';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ productId: string }> },
) {
  try {
    await requireAdmin();
    const { productId } = await context.params;
    const { repository } = createCatalogDeps();
    const product = await new GetAdminProductUseCase(repository).execute(productId);
    return NextResponse.json(product);
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ productId: string }> },
) {
  try {
    await requireAdmin();
    const { productId } = await context.params;
    const body = await request.json();
    const parsed = adminProductUpdateSchema.parse(body);

    const { repository } = createCatalogDeps();
    let previousImageUrls: string[] = [];
    if (parsed.defaultImages !== undefined) {
      const current = await new GetAdminProductUseCase(repository).execute(productId);
      previousImageUrls = current.defaultImages.map((img) => img.url);
    }

    const updated = await new UpdateProductUseCase(repository).execute(productId, parsed);

    if (parsed.defaultImages !== undefined) {
      const nextUrlSet = new Set(updated.defaultImages.map((img) => img.url));
      const removedUrls = previousImageUrls.filter((url) => !nextUrlSet.has(url));
      await cleanupManagedImages(removedUrls);
    }

    revalidateTag('catalog');
    return NextResponse.json(updated);
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ productId: string }> },
) {
  try {
    await requireAdmin();
    const { productId } = await context.params;
    const { repository } = createCatalogDeps();
    const { deletedImageUrls } = await new DeleteProductUseCase(repository).execute(productId);
    await cleanupManagedImages(deletedImageUrls);
    revalidateTag('catalog');
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
