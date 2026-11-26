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
    <div className="grid gap-8 md:grid-cols-2">
      {/* Galeria */}
      <div className="space-y-4">
        <div className="aspect-square overflow-hidden rounded-xl border border-slate-200 bg-white">
          {currentImage ? (
            <img
              src={currentImage.url}
              alt={currentImage.altText ?? product.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Sem imagem
            </div>
          )}
        </div>
        {galleryImages.length > 1 && (
          <div className="flex gap-2 overflow-x-auto">
            {galleryImages.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                aria-label={`Ver imagem ${idx + 1} de ${product.title}`}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${
                  idx === activeImageIdx ? 'border-slate-900' : 'border-slate-200'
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
      </div>

      {/* Detalhes e Seletor */}
      <div className="space-y-6">
        <div>
          <p className="text-sm font-medium text-slate-500">{product.category.name}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            {product.title}
          </h1>
          {!product.isAvailable && (
            <span className="mt-2 inline-block rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">
              Indisponível
            </span>
          )}
        </div>

        {/* Preço */}
        <div>
          {selectedVariant ? (
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-bold text-slate-900">
                {formatBrlFromCents(selectedVariant.effectivePriceCents)}
              </span>
              {selectedVariant.promoPriceCents !== null && (
                <span className="text-sm text-slate-400 line-through">
                  {formatBrlFromCents(selectedVariant.priceCents)}
                </span>
              )}
              {selectedVariant.isLowStock && selectedVariant.availableQuantity !== null && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  Restam {selectedVariant.availableQuantity} unidade(s)
                </span>
              )}
              <span className="ml-auto text-xs font-mono text-slate-500">
                SKU: {selectedVariant.sku}
              </span>
            </div>
          ) : product.priceSummary.minEffectivePriceCents !== null ? (
            <p className="text-2xl font-bold text-slate-900">
              {product.priceSummary.mode === 'FROM' ? 'A partir de ' : ''}
              {formatBrlFromCents(product.priceSummary.minEffectivePriceCents)}
            </p>
          ) : (
            <p className="text-lg font-semibold text-rose-600">Produto indisponível no momento</p>
          )}
        </div>

        <p className="text-sm leading-relaxed text-slate-600">{product.description}</p>

        {/* Seletores de Atributos (FR-011 acessível) */}
        {product.attributes.length > 0 && (
          <div className="space-y-4">
            {product.attributes.map((attr) => {
              const compatible = compatibleByAttr[attr.id] ?? new Set<string>();
              return (
                <fieldset key={attr.id} className="space-y-2">
                  <legend className="text-sm font-semibold text-slate-800">{attr.name}</legend>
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
                            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 ${
                              isSelected
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : isCompatible
                                  ? 'border-slate-300 bg-white text-slate-800 hover:border-slate-500'
                                  : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-50'
                            }`}
                          >
                            <span
                              className="h-4 w-4 rounded-full border border-slate-300"
                              style={{ backgroundColor: val.colorHex ?? '#cbd5e1' }}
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
                          className={`min-w-12 rounded-lg border px-3 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 ${
                            isSelected
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : isCompatible
                                ? 'border-slate-300 bg-white text-slate-800 hover:border-slate-500'
                                : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through opacity-50'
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
        <div className="space-y-3 pt-2">
          <button
            type="button"
            disabled={!canBuy || isAdding}
            onClick={handleAddToCart}
            className="w-full rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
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
              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                feedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              <span>{feedback.message}</span>
              {feedback.type === 'success' && (
                <Link
                  href="/carrinho"
                  className="font-semibold underline underline-offset-2 hover:text-emerald-950"
                >
                  Ver carrinho
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
