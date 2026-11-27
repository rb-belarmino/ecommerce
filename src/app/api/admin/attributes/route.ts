import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { CreateAttributeUseCase } from '@/modules/catalog/application/create-attribute.use-case';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const { repository } = createCatalogDeps();
    const attribute = await new CreateAttributeUseCase(repository).execute(body);
    revalidateTag('catalog');
    return NextResponse.json(attribute, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
