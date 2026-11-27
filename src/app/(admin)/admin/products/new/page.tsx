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
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Novo Produto</h1>
        <p className="text-sm text-slate-600">
          Cadastre um produto simples ou gere automaticamente a matriz de variantes por atributos.
        </p>
      </div>
      <NewProductForm categories={categories} attributes={attributes} />
    </div>
  );
}
