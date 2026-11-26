import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CatalogError } from '@/modules/catalog/domain/errors';
import { getCachedProductBySlug } from '@/modules/catalog/infrastructure/cached-catalog';
import { VariantSelector } from './variant-selector';

export const revalidate = 60;

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let product;
  try {
    product = await getCachedProductBySlug(slug);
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
        <Link href={`/categories/${product.category.slug}`} className="hover:text-slate-900">
          {product.category.name}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-slate-900">{product.title}</span>
      </nav>

      <VariantSelector product={product} />
    </div>
  );
}
