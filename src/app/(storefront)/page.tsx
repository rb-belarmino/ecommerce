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
    <div className="grid gap-8 lg:grid-cols-[248px_1fr]">
      <CatalogFilters
        categories={categories}
        attributes={attributes}
        selectedAttributeSlugs={selectedAttributeSlugs}
        basePath="/"
      />

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#ebebeb] pb-4">
          <div>
            <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">
              {query ? `Resultados para "${query}"` : 'Catálogo'}
            </h1>
            <span className="text-sm text-[#6a6a6a]">
              {productsResult.total} produto(s) encontrado(s)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-[#6a6a6a]">Ordenar:</span>
            {(['newest', 'price_asc', 'price_desc'] as const).map((option) => (
              <Link
                key={option}
                href={buildSortHref(option)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                  sort === option
                    ? 'border-[#222222] bg-[#222222] text-[#ffffff]'
                    : 'border-[#dddddd] bg-[#ffffff] text-[#222222] hover:border-[#222222]'
                }`}
              >
                {SORT_LABELS[option]}
              </Link>
            ))}
          </div>
        </div>

        {productsResult.items.length === 0 ? (
          <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-12 text-center text-sm text-[#6a6a6a]">
            <p>Nenhum produto encontrado para os filtros selecionados.</p>
            {(query || selectedAttributeSlugs.length > 0) && (
              <Link
                href="/"
                className="mt-3 inline-block font-semibold text-[#ff385c] underline underline-offset-2 hover:text-[#e00b41]"
              >
                Limpar busca e filtros
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {productsResult.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
