import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';
import { CreateProductUseCase } from '@/modules/catalog/application/create-product.use-case';
import { ListAdminProductsUseCase } from '@/modules/catalog/application/list-admin-products.use-case';
import type { ProductStatus } from '@/modules/catalog/domain/entities';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';
import { AdjustStockUseCase } from '@/modules/inventory/application/adjust-stock.use-case';
import { createInventoryDeps } from '@/modules/inventory/infrastructure/inventory-container';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') ?? undefined;
    const statusParam = searchParams.get('status');
    const status =
      statusParam === 'DRAFT' || statusParam === 'ACTIVE' || statusParam === 'ARCHIVED'
        ? (statusParam as ProductStatus)
        : undefined;
    const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('limit') ?? '20') || 20));

    const { repository } = createCatalogDeps();
    const result = await new ListAdminProductsUseCase(repository).execute({
      search,
      status,
      page,
      pageSize,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = (await request.json()) as {
      variants?: Array<{ sku?: string; initialStock?: number }>;
    };

    const initialStockBySku = new Map<string, number>();
    if (Array.isArray(body.variants)) {
      for (const v of body.variants) {
        if (v.initialStock !== undefined) {
          if (
            typeof v.initialStock !== 'number' ||
            !Number.isInteger(v.initialStock) ||
            v.initialStock < 0
          ) {
            return NextResponse.json(
              { error: 'Estoque inicial deve ser um número inteiro maior ou igual a zero.' },
              { status: 400 },
            );
          }
          if (v.sku && v.initialStock > 0) {
            initialStockBySku.set(v.sku, v.initialStock);
          }
        }
      }
    }

    const { repository } = createCatalogDeps();
    const product = await new CreateProductUseCase(repository).execute(body);

    if (initialStockBySku.size > 0) {
      const invDeps = createInventoryDeps();
      const adjustStock = new AdjustStockUseCase(invDeps.repository, invDeps.cacheInvalidator);
      for (const variant of product.variants) {
        const qty = initialStockBySku.get(variant.sku);
        if (qty && qty > 0) {
          await adjustStock.execute(variant.id, {
            type: 'ADJUSTMENT',
            quantityDelta: qty,
            reason: 'Estoque inicial no cadastro pelo painel admin',
          });
        }
      }
    }

    revalidateTag('catalog');
    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
