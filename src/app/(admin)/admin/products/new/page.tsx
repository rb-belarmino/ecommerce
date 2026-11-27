import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';
import { NewProductForm } from './new-product-form';

export const dynamic = 'force-dynamic';

export default async function AdminNewProductPage() {
  const { repository } = createCatalogDeps();
  const [categories, attributes] = await Promise.all([
    repository.listActiveCategories(),
    repository.listAttributes(),
  ]);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#ebebeb] pb-4">
        <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">Novo Produto</h1>
        <p className="text-sm text-[#6a6a6a]">
          Cadastre um produto simples ou gere automaticamente a matriz de variantes por atributos.
        </p>
      </div>
      <NewProductForm categories={categories} attributes={attributes} />
    </div>
  );
}
