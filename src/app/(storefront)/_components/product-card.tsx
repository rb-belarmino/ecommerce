import Link from 'next/link';
import type { ProductCardDTO } from '@/modules/catalog/application/list-products.use-case';
import { formatBrlFromCents } from '@/shared/utils/money';

export function ProductCard({ product }: { product: ProductCardDTO }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:shadow-md"
    >
      <div className="relative aspect-square bg-slate-100">
        {product.primaryImage ? (
          <img
            src={product.primaryImage.url}
            alt={product.primaryImage.altText ?? product.title}
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            Sem imagem
          </div>
        )}
        {!product.isAvailable && (
          <span className="absolute left-3 top-3 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white">
            Indisponível
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-xs font-medium text-slate-500">{product.category.name}</p>
          <h2 className="mt-1 line-clamp-2 text-base font-semibold text-slate-900">
            {product.title}
          </h2>
        </div>

        <div className="mt-3">
          {product.priceSummary.minEffectivePriceCents !== null ? (
            <p className="text-base font-bold text-slate-900">
              {product.priceSummary.mode === 'FROM' ? 'A partir de ' : ''}
              {formatBrlFromCents(product.priceSummary.minEffectivePriceCents)}
            </p>
          ) : (
            <p className="text-sm font-medium text-rose-600">Indisponível</p>
          )}
        </div>
      </div>
    </Link>
  );
}
