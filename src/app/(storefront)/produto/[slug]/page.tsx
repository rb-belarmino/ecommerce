import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GetProductBySlugUseCase } from '@/modules/catalog/application/get-product-by-slug.use-case';
import { CatalogError } from '@/modules/catalog/domain/errors';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';
import { VariantSelector } from './variant-selector';

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { repository, availability } = createCatalogDeps();
  const useCase = new GetProductBySlugUseCase(repository, availability);

  let product;
  try {
    product = await useCase.execute(slug);
  } catch (error) {
    if (error instanceof CatalogError && error.code === 'NOT_FOUND') {
      notFound();
    }
    throw error;
  }

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link href="/" className="hover:text-slate-900">
          Catálogo
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/categoria/${product.category.slug}`} className="hover:text-slate-900">
          {product.category.name}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-slate-900">{product.title}</span>
      </nav>

      <VariantSelector product={product} />
    </div>
  );
}
