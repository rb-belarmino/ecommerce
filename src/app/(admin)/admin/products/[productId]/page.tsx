import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GetAdminProductUseCase } from '@/modules/catalog/application/get-admin-product.use-case';
import { ListCategoriesUseCase } from '@/modules/catalog/application/list-products.use-case';
import { CatalogError } from '@/modules/catalog/domain/errors';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';
import { GetStockByVariantUseCase } from '@/modules/inventory/application/get-stock-by-variant.use-case';
import { createInventoryDeps } from '@/modules/inventory/infrastructure/inventory-container';
import { ProductEditForm } from './product-edit-form';

export const dynamic = 'force-dynamic';

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const { repository } = createCatalogDeps();

  let product;
  try {
    product = await new GetAdminProductUseCase(repository).execute(productId);
  } catch (error) {
    if (error instanceof CatalogError && error.code === 'NOT_FOUND') {
      notFound();
    }
    throw error;
  }

  const categories = await new ListCategoriesUseCase(repository).execute();
  const invDeps = createInventoryDeps();
  const getStock = new GetStockByVariantUseCase(invDeps.repository);

  const stockEntries = await Promise.all(
    product.variants.map(async (variant) => {
      try {
        const result = await getStock.execute(variant.id);
        return [
          variant.id,
          {
            availableQuantity: Math.max(0, result.stock.onHand - result.stock.reserved),
            reservedQuantity: result.stock.reserved,
          },
        ] as const;
      } catch {
        return [
          variant.id,
          {
            availableQuantity: 0,
            reservedQuantity: 0,
          },
        ] as const;
      }
    }),
  );

  const initialStockByVariant = Object.fromEntries(stockEntries);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebebeb] pb-4">
        <div>
          <p className="text-xs font-medium text-[#6a6a6a]">
            <Link href="/admin/products" className="hover:underline">
              Produtos &amp; Estoque
            </Link>{' '}
            / {product.title}
          </p>
          <h1 className="mt-1 text-[28px] font-bold leading-[1.4] text-[#222222]">
            Editar Produto
          </h1>
          <p className="text-xs text-[#6a6a6a]">Slug: /{product.slug}</p>
        </div>

        <div className="flex gap-2">
          {product.status === 'ACTIVE' && (
            <Link href={`/products/${product.slug}`} className="btn-secondary-sm">
              Ver na loja ↗
            </Link>
          )}
          <Link href="/admin/products" className="btn-secondary-sm">
            ← Voltar para listagem
          </Link>
        </div>
      </div>

      <ProductEditForm
        product={product}
        categories={categories}
        initialStockByVariant={initialStockByVariant}
      />
    </div>
  );
}
