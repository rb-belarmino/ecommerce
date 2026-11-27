import Link from 'next/link';
import type { ProductCardDTO } from '@/modules/catalog/application/list-products.use-case';
import { formatBrlFromCents } from '@/shared/utils/money';

export function ProductCard({ product }: { product: ProductCardDTO }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col rounded-[14px] bg-[#ffffff] transition duration-150 hover:shadow-[rgba(0,0,0,0.02)_0_0_0_1px,rgba(0,0,0,0.04)_0_2px_6px_0,rgba(0,0,0,0.1)_0_4px_8px_0]"
    >
      <div className="relative aspect-square overflow-hidden rounded-[14px] bg-[#f7f7f7]">
        {product.primaryImage ? (
          <img
            src={product.primaryImage.url}
            alt={product.primaryImage.altText ?? product.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-[#6a6a6a]">
            Sem imagem
          </div>
        )}
        {!product.isAvailable && (
          <span className="shadow-float absolute left-3 top-3 rounded-full bg-[#ffffff] px-3 py-1 text-[11px] font-semibold text-[#c13515]">
            Indisponível
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-sm text-[#6a6a6a]">{product.category.name}</p>
          <h2 className="mt-1 line-clamp-2 text-base font-semibold leading-[1.25] text-[#222222]">
            {product.title}
          </h2>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          {product.priceSummary.minEffectivePriceCents !== null ? (
            <p className="text-sm font-semibold text-[#222222]">
              {product.priceSummary.mode === 'FROM' ? (
                <span className="font-normal text-[#6a6a6a]">A partir de </span>
              ) : null}
              {formatBrlFromCents(product.priceSummary.minEffectivePriceCents)}
            </p>
          ) : (
            <p className="text-sm font-medium text-[#c13515]">Indisponível</p>
          )}
        </div>
      </div>
    </Link>
  );
}
