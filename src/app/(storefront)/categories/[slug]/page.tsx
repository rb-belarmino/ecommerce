import type { Metadata } from 'next';
import {
  getCachedAttributes,
  getCachedCategories,
  getCachedProductsList,
} from '@/modules/catalog/infrastructure/cached-catalog';
import { CatalogFilters } from '../../_components/catalog-filters';
import { ProductCard } from '../../_components/product-card';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCachedCategories();
  const activeCategory = categories.find((c) => c.slug === slug);
  const name = activeCategory?.name ?? 'Categoria';
  return {
    title: `${name} | Loja Variável`,
    description: `Confira produtos da categoria ${name} na Loja Variável.`,
  };
}

export default async function CategoryListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ attributes?: string; page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const selectedAttributeSlugs = sp.attributes
    ? sp.attributes.split(',').map((s) => s.trim()).filter(Boolean)
    : [];
  const page = Math.max(1, Number(sp.page ?? '1') || 1);

  const [productsResult, categories, attributes] = await Promise.all([
    getCachedProductsList({
      categorySlug: slug,
      attributeValueSlugs: selectedAttributeSlugs,
      page,
      pageSize: 12,
    }),
    getCachedCategories(),
    getCachedAttributes(),
  ]);

  const activeCategory = categories.find((c) => c.slug === slug);

  return (
    <div className="grid gap-8 lg:grid-cols-[248px_1fr]">
      <CatalogFilters
        categories={categories}
        attributes={attributes}
        activeCategorySlug={slug}
        selectedAttributeSlugs={selectedAttributeSlugs}
        basePath={`/categories/${slug}`}
      />

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#ebebeb] pb-4">
          <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">
            {activeCategory ? activeCategory.name : 'Categoria'}
          </h1>
          <span className="text-sm text-[#6a6a6a]">
            {productsResult.total} produto(s) encontrado(s)
          </span>
        </div>

        {productsResult.items.length === 0 ? (
          <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-12 text-center text-sm text-[#6a6a6a]">
            Nenhum produto encontrado nesta categoria.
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
