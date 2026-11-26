import {
  getCachedAttributes,
  getCachedCategories,
  getCachedProductsList,
} from '@/modules/catalog/infrastructure/cached-catalog';
import { CatalogFilters } from './_components/catalog-filters';
import { ProductCard } from './_components/product-card';

export const revalidate = 60;

export default async function StorefrontHomePage({
  searchParams,
}: {
  searchParams: Promise<{ attributes?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const selectedAttributeSlugs = sp.attributes
    ? sp.attributes.split(',').map((s) => s.trim()).filter(Boolean)
    : [];
  const page = Math.max(1, Number(sp.page ?? '1') || 1);

  const [productsResult, categories, attributes] = await Promise.all([
    getCachedProductsList({
      attributeValueSlugs: selectedAttributeSlugs,
      page,
      pageSize: 12,
    }),
    getCachedCategories(),
    getCachedAttributes(),
  ]);

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
      <CatalogFilters
        categories={categories}
        attributes={attributes}
        selectedAttributeSlugs={selectedAttributeSlugs}
        basePath="/"
      />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Catálogo</h1>
          <span className="text-sm text-slate-500">
            {productsResult.total} produto(s) encontrado(s)
          </span>
        </div>

        {productsResult.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            Nenhum produto encontrado para os filtros selecionados.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {productsResult.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
