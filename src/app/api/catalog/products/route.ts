import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { CreateProductUseCase } from '@/modules/catalog/application/create-product.use-case';
import { ListProductsUseCase } from '@/modules/catalog/application/list-products.use-case';
import { listProductsQuerySchema } from '@/modules/catalog/domain/validators';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';
import { handleCatalogHttpError } from '@/modules/catalog/infrastructure/http-error';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = listProductsQuerySchema.parse({
      categorySlug: searchParams.get('categorySlug') ?? undefined,
      attributeValues: searchParams.get('attributeValues') ?? undefined,
      page: searchParams.get('page') ?? undefined,
      pageSize: searchParams.get('pageSize') ?? undefined,
    });

    const attributeValueSlugs = parsed.attributeValues
      ? parsed.attributeValues
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;

    const { repository, availability } = createCatalogDeps();
    const useCase = new ListProductsUseCase(repository, availability);
    const result = await useCase.execute({
      categorySlug: parsed.categorySlug,
      attributeValueSlugs,
      page: parsed.page,
      pageSize: parsed.pageSize,
    });

    return NextResponse.json({
      data: result.items,
      meta: {
        page: result.page,
        pageSize: result.pageSize,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    return handleCatalogHttpError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { repository } = createCatalogDeps();
    const useCase = new CreateProductUseCase(repository);
    const data = await useCase.execute(body);
    revalidateTag('catalog');
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return handleCatalogHttpError(error);
  }
}
