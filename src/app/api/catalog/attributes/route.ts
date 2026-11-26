import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { CreateAttributeUseCase } from '@/modules/catalog/application/create-attribute.use-case';
import { ListAttributesUseCase } from '@/modules/catalog/application/list-products.use-case';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';
import { handleCatalogHttpError } from '@/modules/catalog/infrastructure/http-error';

export async function GET() {
  try {
    const { repository } = createCatalogDeps();
    const useCase = new ListAttributesUseCase(repository);
    const data = await useCase.execute();
    return NextResponse.json({ data });
  } catch (error) {
    return handleCatalogHttpError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { repository } = createCatalogDeps();
    const useCase = new CreateAttributeUseCase(repository);
    const data = await useCase.execute(body);
    revalidateTag('catalog');
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return handleCatalogHttpError(error);
  }
}
