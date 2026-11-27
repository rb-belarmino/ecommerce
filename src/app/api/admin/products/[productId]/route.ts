import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { adminProductUpdateSchema } from '@/modules/admin/domain/validators';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { GetAdminProductUseCase } from '@/modules/catalog/application/get-admin-product.use-case';
import { UpdateProductUseCase } from '@/modules/catalog/application/update-product.use-case';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';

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
    const updated = await new UpdateProductUseCase(repository).execute(productId, parsed);
    revalidateTag('catalog');
    return NextResponse.json(updated);
  } catch (error) {
    return handleAdminApiError(error);
  }
}
