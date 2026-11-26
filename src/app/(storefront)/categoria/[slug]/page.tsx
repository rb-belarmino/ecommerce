import {
  ListAttributesUseCase,
  ListCategoriesUseCase,
  ListProductsUseCase,
} from '@/modules/catalog/application/list-products.use-case';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';
import { CatalogFilters } from '../../_components/catalog-filters';
import { ProductCard } from '../../_components/product-card';

export const dynamic = 'force-dynamic';

export default async function CategoryListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ atributos?: string; page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const selectedAttributeSlugs = sp.atributos
    ? sp.atributos.split(',').map((s) => s.trim()).filter(Boolean)
    : [];
  const page = Math.max(1, Number(sp.page ?? '1') || 1);

  const { repository, availability } = createCatalogDeps();
  const [productsResult, categories, attributes] = await Promise.all([
    new ListProductsUseCase(repository, availability).execute({
      categorySlug: slug,
      attributeValueSlugs: selectedAttributeSlugs,
      page,
      pageSize: 12,
    }),
    new ListCategoriesUseCase(repository).execute(),
    new ListAttributesUseCase(repository).execute(),
  ]);

  const activeCategory = categories.find((c) => c.slug === slug);

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
      <CatalogFilters
        categories={categories}
        attributes={attributes}
        activeCategorySlug={slug}
        selectedAttributeSlugs={selectedAttributeSlugs}
        basePath={`/categoria/${slug}`}
      />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {activeCategory ? activeCategory.name : 'Categoria'}
          </h1>
          <span className="text-sm text-slate-500">
            {productsResult.total} produto(s) encontrado(s)
          </span>
        </div>

        {productsResult.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            Nenhum produto encontrado nesta categoria.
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
