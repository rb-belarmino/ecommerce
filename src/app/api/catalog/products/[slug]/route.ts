import { NextResponse } from 'next/server';
import { GetProductBySlugUseCase } from '@/modules/catalog/application/get-product-by-slug.use-case';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';
import { handleCatalogHttpError } from '@/modules/catalog/infrastructure/http-error';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const { repository, availability } = createCatalogDeps();
    const useCase = new GetProductBySlugUseCase(repository, availability);
    const data = await useCase.execute(slug);
    return NextResponse.json({ data });
  } catch (error) {
    return handleCatalogHttpError(error);
  }
}
