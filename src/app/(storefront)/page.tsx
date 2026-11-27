import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getCachedAttributes,
  getCachedCategories,
  getCachedProductsList,
} from '@/modules/catalog/infrastructure/cached-catalog';
import type { ProductSortOption } from '@/modules/catalog/ports/catalog-repository.port';
import { CatalogFilters } from './_components/catalog-filters';
import { ProductCard } from './_components/product-card';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Catálogo | Loja Variável',
  description:
    'Explore produtos variáveis com múltiplas cores, tamanhos, combinações e envio para todo o Brasil.',
};

const SORT_LABELS: Record<ProductSortOption, string> = {
  newest: 'Mais recentes',
  price_asc: 'Menor preço',
  price_desc: 'Maior preço',
};

export default async function StorefrontHomePage({
  searchParams,
}: {
  searchParams: Promise<{ attributes?: string; page?: string; q?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const selectedAttributeSlugs = sp.attributes
    ? sp.attributes.split(',').map((s) => s.trim()).filter(Boolean)
    : [];
  const page = Math.max(1, Number(sp.page ?? '1') || 1);
  const query = sp.q?.trim() || undefined;
  const sort: ProductSortOption =
    sp.sort === 'price_asc' || sp.sort === 'price_desc' ? sp.sort : 'newest';

  const [productsResult, categories, attributes] = await Promise.all([
    getCachedProductsList({
      attributeValueSlugs: selectedAttributeSlugs,
      query,
      sort,
      page,
      pageSize: 12,
    }),
    getCachedCategories(),
    getCachedAttributes(),
  ]);

  function buildSortHref(nextSort: ProductSortOption): string {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (selectedAttributeSlugs.length > 0) params.set('attributes', selectedAttributeSlugs.join(','));
    if (nextSort !== 'newest') params.set('sort', nextSort);
    const qs = params.toString();
    return qs ? `/?${qs}` : '/';
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
      <CatalogFilters
        categories={categories}
        attributes={attributes}
        selectedAttributeSlugs={selectedAttributeSlugs}
        basePath="/"
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {query ? `Resultados para "${query}"` : 'Catálogo'}
            </h1>
            <span className="text-sm text-slate-500">
              {productsResult.total} produto(s) encontrado(s)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-500">Ordenar:</span>
            {(['newest', 'price_asc', 'price_desc'] as const).map((option) => (
              <Link
                key={option}
                href={buildSortHref(option)}
                className={`rounded-lg border px-2.5 py-1 font-medium ${
                  sort === option
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {SORT_LABELS[option]}
              </Link>
            ))}
          </div>
        </div>

        {productsResult.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            <p>Nenhum produto encontrado para os filtros selecionados.</p>
            {(query || selectedAttributeSlugs.length > 0) && (
              <Link
                href="/"
                className="mt-3 inline-block font-semibold text-slate-900 underline"
              >
                Limpar busca e filtros
              </Link>
            )}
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
