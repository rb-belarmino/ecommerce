import Link from 'next/link';
import {
  ListAttributesUseCase,
  ListCategoriesUseCase,
} from '@/modules/catalog/application/list-products.use-case';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';
import { ProductCreateForm } from './product-create-form';

export const dynamic = 'force-dynamic';

export default async function AdminNewProductPage() {
  const { repository } = createCatalogDeps();
  const [categories, attributes] = await Promise.all([
    new ListCategoriesUseCase(repository).execute(),
    new ListAttributesUseCase(repository).execute(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebebeb] pb-4">
        <div>
          <p className="text-xs font-medium text-[#6a6a6a]">
            <Link href="/admin/products" className="hover:underline">
              Produtos &amp; Estoque
            </Link>{' '}
            / Novo Produto
          </p>
          <h1 className="mt-1 text-[28px] font-bold leading-[1.4] text-[#222222]">
            Novo Produto
          </h1>
        </div>
        <Link href="/admin/products" className="btn-secondary-sm">
          ← Voltar para listagem
        </Link>
      </div>

      <ProductCreateForm initialCategories={categories} initialAttributes={attributes} />
    </div>
  );
}
