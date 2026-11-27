'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useCart } from '@/app/(storefront)/_components/cart-provider';
import type { CartSummary } from '@/modules/cart/domain/entities';
import type { ProductDetailDTO } from '@/modules/catalog/application/get-product-by-slug.use-case';
import { formatBrlFromCents } from '@/shared/utils/money';

interface VariantSelectorProps {
  product: ProductDetailDTO;
}

export function VariantSelector({ product }: VariantSelectorProps) {
  const { setCart } = useCart();
  const [selectedByAttr, setSelectedByAttr] = useState<Record<string, string>>({});
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isAdding, setIsAdding] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const selectedVariant = useMemo(() => {
    if (product.autoSelectVariantId) {
      return product.variants.find((v) => v.id === product.autoSelectVariantId) ?? null;
    }
    if (product.attributes.length === 0) return null;
    const allSelected = product.attributes.every((a) => Boolean(selectedByAttr[a.id]));
    if (!allSelected) return null;

    const selectedValues = product.attributes.map((a) => selectedByAttr[a.id]);
    return (
      product.variants.find(
        (v) =>
          v.attributeValueIds.length === selectedValues.length &&
          selectedValues.every((id) => v.attributeValueIds.includes(id)),
      ) ?? null
    );
  }, [product, selectedByAttr]);

  const compatibleByAttr = useMemo(() => {
    const map: Record<string, Set<string>> = {};
    const availableVariants = product.variants.filter((v) => v.isAvailable);

    for (const attr of product.attributes) {
      const compatible = new Set<string>();
      for (const val of attr.values) {
        const candidate = { ...selectedByAttr, [attr.id]: val.id };
        const hasAvailableMatch = availableVariants.some((v) =>
          Object.values(candidate).every((valId) => v.attributeValueIds.includes(valId)),
        );
        if (hasAvailableMatch) {
          compatible.add(val.id);
        }
      }
      map[attr.id] = compatible;
    }
    return map;
  }, [product, selectedByAttr]);

  const galleryImages = useMemo(() => {
    if (selectedVariant && selectedVariant.images.length > 0) {
      return selectedVariant.images;
    }
    return product.defaultImages;
  }, [product.defaultImages, selectedVariant]);

  const currentImage = galleryImages[activeImageIdx] ?? galleryImages[0] ?? null;

  function handleSelect(attrId: string, valueId: string) {
    setActiveImageIdx(0);
    setFeedback(null);
    setSelectedByAttr((prev) => {
      if (prev[attrId] === valueId) {
        const next = { ...prev };
        delete next[attrId];
        return next;
      }
      return { ...prev, [attrId]: valueId };
    });
  }

  const canBuy = Boolean(selectedVariant && selectedVariant.isAvailable);

  async function handleAddToCart() {
    if (!selectedVariant || !selectedVariant.isAvailable || isAdding) return;
    setIsAdding(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/cart/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId: selectedVariant.id, quantity: 1 }),
      });
      const json = (await res.json()) as {
        data?: CartSummary;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setFeedback({
          type: 'error',
          message: json.error?.message ?? 'Não foi possível adicionar ao carrinho.',
        });
        return;
      }
      setCart(json.data);
      setFeedback({
        type: 'success',
        message: 'Produto adicionado ao carrinho!',
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'Erro de conexão ao adicionar ao carrinho.',
      });
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-start">
      {/* Galeria & Descrição */}
      <div className="space-y-6">
        <div className="aspect-square overflow-hidden rounded-[14px] border border-[#dddddd] bg-[#f7f7f7]">
          {currentImage ? (
            <img
              src={currentImage.url}
              alt={currentImage.altText ?? product.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[#6a6a6a]">
              Sem imagem
            </div>
          )}
        </div>

        {galleryImages.length > 1 && (
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {galleryImages.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                aria-label={`Ver imagem ${idx + 1} de ${product.title}`}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                  idx === activeImageIdx
                    ? 'border-[#222222]'
                    : 'border-[#dddddd] hover:border-[#c1c1c1]'
                }`}
              >
                <img
                  src={img.url}
                  alt={img.altText ?? product.title}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        <div className="border-t border-[#ebebeb] pt-6">
          <p className="text-sm font-medium text-[#6a6a6a]">{product.category.name}</p>
          <h1 className="mt-1 text-[22px] font-medium leading-[1.18] tracking-[-0.44px] text-[#222222]">
            {product.title}
          </h1>
          {!product.isAvailable && (
            <span className="mt-2 inline-block rounded-full bg-[#f7f7f7] px-3 py-1 text-xs font-semibold text-[#c13515]">
              Indisponível
            </span>
          )}
          <p className="mt-4 text-base leading-relaxed text-[#3f3f3f]">{product.description}</p>
        </div>
      </div>

      {/* Reservation-style sticky card */}
      <aside className="shadow-float space-y-6 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6 lg:sticky lg:top-28">
        <div>
          {selectedVariant ? (
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="text-[21px] font-bold leading-[1.43] text-[#222222]">
                {formatBrlFromCents(selectedVariant.effectivePriceCents)}
              </span>
              {selectedVariant.promoPriceCents !== null && (
                <span className="text-sm text-[#6a6a6a] line-through">
                  {formatBrlFromCents(selectedVariant.priceCents)}
                </span>
              )}
              {selectedVariant.isLowStock && selectedVariant.availableQuantity !== null && (
                <span className="rounded-full bg-[#f7f7f7] px-2.5 py-0.5 text-xs font-semibold text-[#c13515]">
                  Restam {selectedVariant.availableQuantity} un.
                </span>
              )}
              <span className="ml-auto text-xs font-mono text-[#6a6a6a]">
                SKU: {selectedVariant.sku}
              </span>
            </div>
          ) : product.priceSummary.minEffectivePriceCents !== null ? (
            <p className="text-[21px] font-bold leading-[1.43] text-[#222222]">
              {product.priceSummary.mode === 'FROM' ? (
                <span className="text-sm font-normal text-[#6a6a6a]">A partir de </span>
              ) : null}
              {formatBrlFromCents(product.priceSummary.minEffectivePriceCents)}
            </p>
          ) : (
            <p className="text-base font-semibold text-[#c13515]">
              Produto indisponível no momento
            </p>
          )}
        </div>

        {/* Seletores de Atributos */}
        {product.attributes.length > 0 && (
          <div className="space-y-4 border-t border-[#ebebeb] pt-5">
            {product.attributes.map((attr) => {
              const compatible = compatibleByAttr[attr.id] ?? new Set<string>();
              return (
                <fieldset key={attr.id} className="space-y-2">
                  <legend className="text-sm font-semibold text-[#222222]">{attr.name}</legend>
                  <div className="flex flex-wrap gap-2" role="group" aria-label={attr.name}>
                    {attr.values.map((val) => {
                      const isSelected = selectedByAttr[attr.id] === val.id;
                      const isCompatible = compatible.has(val.id);
                      const label = `${attr.name}: ${val.value}${
                        isCompatible ? '' : ' (indisponível)'
                      }`;

                      if (attr.displayType === 'COLOR_SWATCH') {
                        return (
                          <button
                            key={val.id}
                            type="button"
                            onClick={() => isCompatible && handleSelect(attr.id, val.id)}
                            aria-label={label}
                            aria-pressed={isSelected}
                            aria-disabled={!isCompatible}
                            disabled={!isCompatible}
                            title={val.value}
                            className={`flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                              isSelected
                                ? 'border-[#222222] bg-[#222222] text-[#ffffff]'
                                : isCompatible
                                  ? 'border-[#dddddd] bg-[#ffffff] text-[#222222] hover:border-[#222222]'
                                  : 'cursor-not-allowed border-[#ebebeb] bg-[#f7f7f7] text-[#929292] opacity-60'
                            }`}
                          >
                            <span
                              className="h-4 w-4 rounded-full border border-[#dddddd]"
                              style={{ backgroundColor: val.colorHex ?? '#c1c1c1' }}
                              aria-hidden="true"
                            />
                            <span>{val.value}</span>
                          </button>
                        );
                      }

                      return (
                        <button
                          key={val.id}
                          type="button"
                          onClick={() => isCompatible && handleSelect(attr.id, val.id)}
                          aria-label={label}
                          aria-pressed={isSelected}
                          aria-disabled={!isCompatible}
                          disabled={!isCompatible}
                          className={`min-h-10 min-w-12 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                            isSelected
                              ? 'border-[#222222] bg-[#222222] text-[#ffffff]'
                              : isCompatible
                                ? 'border-[#dddddd] bg-[#ffffff] text-[#222222] hover:border-[#222222]'
                                : 'cursor-not-allowed border-[#ebebeb] bg-[#f7f7f7] text-[#929292] line-through opacity-60'
                          }`}
                        >
                          {val.value}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>
        )}

        {/* CTA de Compra */}
        <div className="space-y-3 pt-1">
          <button
            type="button"
            disabled={!canBuy || isAdding}
            onClick={handleAddToCart}
            className="btn-primary w-full"
          >
            {isAdding
              ? 'Adicionando...'
              : !product.isAvailable
                ? 'Produto Indisponível'
                : !selectedVariant
                  ? 'Selecione as opções acima'
                  : !selectedVariant.isAvailable
                    ? 'Combinação Indisponível'
                    : 'Adicionar ao Carrinho'}
          </button>

          {feedback && (
            <div
              role="status"
              className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
                feedback.type === 'success'
                  ? 'border-[#dddddd] bg-[#f7f7f7] text-[#222222]'
                  : 'border-[#c13515]/30 bg-[#fff5f5] text-[#c13515]'
              }`}
            >
              <span>{feedback.message}</span>
              {feedback.type === 'success' && (
                <Link
                  href="/cart"
                  className="font-semibold text-[#ff385c] underline underline-offset-2 hover:text-[#e00b41]"
                >
                  Ver carrinho
                </Link>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
