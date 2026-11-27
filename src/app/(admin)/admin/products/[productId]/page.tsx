import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GetAdminProductUseCase } from '@/modules/catalog/application/get-admin-product.use-case';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';
import { GetStockByVariantUseCase } from '@/modules/inventory/application/get-stock-by-variant.use-case';
import { createInventoryDeps } from '@/modules/inventory/infrastructure/inventory-container';
import { EditProductForm } from './edit-product-form';

export const dynamic = 'force-dynamic';

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const { repository } = createCatalogDeps();

  let product;
  try {
    product = await new GetAdminProductUseCase(repository).execute(productId);
  } catch {
    notFound();
  }

  const categories = await repository.listActiveCategories();
  const invDeps = createInventoryDeps();
  const getStock = new GetStockByVariantUseCase(invDeps.repository);

  const stockByVariant: Record<string, { available: number; reserved: number }> = {};
  await Promise.all(
    product.variants.map(async (v) => {
      try {
        const result = await getStock.execute(v.id);
        stockByVariant[v.id] = {
          available: Math.max(0, result.stock.onHand - result.stock.reserved),
          reserved: result.stock.reserved,
        };
      } catch {
        stockByVariant[v.id] = { available: 0, reserved: 0 };
      }
    }),
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/products" className="text-xs text-slate-500 hover:underline">
            &larr; Voltar para produtos
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{product.title}</h1>
        </div>
      </div>

      <EditProductForm
        product={product}
        categories={categories}
        initialStock={stockByVariant}
      />
    </div>
  );
}
