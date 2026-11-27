import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CatalogError } from '@/modules/catalog/domain/errors';
import { getCachedProductBySlug } from '@/modules/catalog/infrastructure/cached-catalog';
import { getSessionUser } from '@/modules/customers/infrastructure/auth-session';
import { ListProductReviewsUseCase } from '@/modules/reviews/application/list-product-reviews.use-case';
import { createReviewsDeps } from '@/modules/reviews/infrastructure/reviews-container';
import { ProductReviewsSection } from './product-reviews';
import { VariantSelector } from './variant-selector';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const product = await getCachedProductBySlug(slug);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
    const primaryImage = product.defaultImages[0]?.url;

    return {
      title: `${product.title} | Loja Variável`,
      description: product.description.slice(0, 160),
      alternates: {
        canonical: `${appUrl}/products/${product.slug}`,
      },
      openGraph: {
        title: product.title,
        description: product.description.slice(0, 160),
        ...(primaryImage ? { images: [{ url: primaryImage }] } : {}),
      },
    };
  } catch {
    return { title: 'Produto não encontrado | Loja Variável' };
  }
}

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

  const [{ repository, productLookup }, session] = await Promise.all([
    Promise.resolve(createReviewsDeps()),
    getSessionUser(),
  ]);

  const reviewsSummary = await new ListProductReviewsUseCase(
    repository,
    productLookup,
  ).execute(slug);

  const activePrices = product.variants.map((v) => v.effectivePriceCents);
  const minPriceReais =
    activePrices.length > 0 ? (Math.min(...activePrices) / 100).toFixed(2) : '0.00';
  const hasStock = product.variants.some((v) => v.isAvailable);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description,
    category: product.category.name,
    ...(product.defaultImages[0]?.url ? { image: [product.defaultImages[0].url] } : {}),
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BRL',
      price: minPriceReais,
      availability: hasStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    ...(reviewsSummary.totalReviews > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: reviewsSummary.averageRating,
            reviewCount: reviewsSummary.totalReviews,
          },
        }
      : {}),
  };

  return (
    <div className="mx-auto max-w-[1080px] space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-[#6a6a6a]">
        <Link href="/" className="hover:text-[#222222] hover:underline">
          Catálogo
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/categories/${product.category.slug}`}
          className="hover:text-[#222222] hover:underline"
        >
          {product.category.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-medium text-[#222222]">{product.title}</span>
      </nav>

      <VariantSelector product={product} />

      <ProductReviewsSection
        productSlug={product.slug}
        initialAverageRating={reviewsSummary.averageRating}
        initialTotalReviews={reviewsSummary.totalReviews}
        initialReviews={reviewsSummary.reviews}
        isAuthenticated={Boolean(session)}
      />
    </div>
  );
}
