'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCart } from '@/app/(storefront)/_components/cart-provider';
import type { CartSummary } from '@/modules/cart/domain/entities';
import type { AppliedCouponResult } from '@/modules/coupons/domain/entities';
import type { ShippingQuote } from '@/modules/shipping/domain/entities';
import { formatBrlFromCents } from '@/shared/utils/money';

export function CartView({ initialCart }: { initialCart: CartSummary }) {
  const { cart: contextCart, setCart } = useCart();
  const cart = contextCart ?? initialCart;
  const [busyVariantId, setBusyVariantId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [postalCode, setPostalCode] = useState('');
  const [quotes, setQuotes] = useState<ShippingQuote[]>([]);
  const [selectedQuote, setSelectedQuote] = useState<ShippingQuote | null>(null);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [loadingShipping, setLoadingShipping] = useState(false);

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponResult | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [loadingCoupon, setLoadingCoupon] = useState(false);

  async function updateQuantity(variantId: string, quantity: number) {
    setBusyVariantId(variantId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/cart/items/${variantId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
      });
      const json = (await res.json()) as {
        data?: CartSummary;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setErrorMsg(json.error?.message ?? 'Não foi possível atualizar a quantidade.');
        return;
      }
      setCart(json.data);
    } finally {
      setBusyVariantId(null);
    }
  }

  async function removeItem(variantId: string) {
    setBusyVariantId(variantId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/cart/items/${variantId}`, { method: 'DELETE' });
      const json = (await res.json()) as { data?: CartSummary };
      if (res.ok && json.data) {
        setCart(json.data);
      }
    } finally {
      setBusyVariantId(null);
    }
  }

  async function handleQuoteShipping(e: React.FormEvent) {
    e.preventDefault();
    setLoadingShipping(true);
    setShippingError(null);
    try {
      const res = await fetch('/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postalCode,
          items: cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        }),
      });
      const json = (await res.json()) as {
        data?: { quotes: ShippingQuote[] };
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setShippingError(json.error?.message ?? 'Não foi possível calcular o frete.');
        setQuotes([]);
        setSelectedQuote(null);
        return;
      }
      setQuotes(json.data.quotes);
      setSelectedQuote(json.data.quotes[0] ?? null);
    } finally {
      setLoadingShipping(false);
    }
  }

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    setLoadingCoupon(true);
    setCouponError(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: couponCode,
          subtotalCents: cart.subtotalCents,
        }),
      });
      const json = (await res.json()) as {
        data?: AppliedCouponResult;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setCouponError(json.error?.message ?? 'Cupom inválido.');
        setAppliedCoupon(null);
        return;
      }
      setAppliedCoupon(json.data);
    } finally {
      setLoadingCoupon(false);
    }
  }

  if (cart.items.length === 0) {
    return (
      <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-12 text-center">
        <h1 className="text-[22px] font-medium tracking-[-0.44px] text-[#222222]">
          Seu carrinho está vazio
        </h1>
        <p className="mt-2 text-sm text-[#6a6a6a]">
          Explore o catálogo para escolher produtos e variações.
        </p>
        <Link href="/" className="btn-primary mt-6">
          Ver catálogo
        </Link>
      </div>
    );
  }

  const shippingCents = selectedQuote?.priceCents ?? 0;
  const discountCents = appliedCoupon
    ? Math.min(appliedCoupon.discountCents, cart.subtotalCents)
    : 0;
  const estimatedTotalCents = cart.subtotalCents + shippingCents - discountCents;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
      <div className="space-y-4">
        <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">
          Carrinho ({cart.totalItems} {cart.totalItems === 1 ? 'item' : 'itens'})
        </h1>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-4 py-3 text-sm text-[#c13515]"
          >
            {errorMsg}
          </div>
        )}

        <div className="divide-y divide-[#ebebeb] rounded-[14px] border border-[#dddddd] bg-[#ffffff]">
          {cart.items.map((item) => {
            const isBusy = busyVariantId === item.variantId;
            return (
              <div
                key={item.variantId}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[14px] border border-[#ebebeb] bg-[#f7f7f7]">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.productTitle}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>

                <div className="flex-1 space-y-1">
                  {item.productSlug ? (
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="text-base font-semibold text-[#222222] hover:underline"
                    >
                      {item.productTitle}
                    </Link>
                  ) : (
                    <p className="text-base font-semibold text-[#222222]">{item.productTitle}</p>
                  )}

                  {item.attributesSummary && (
                    <p className="text-sm text-[#6a6a6a]">{item.attributesSummary}</p>
                  )}
                  <p className="text-xs font-mono text-[#6a6a6a]">SKU: {item.sku}</p>

                  {item.status === 'UNAVAILABLE' && (
                    <span className="inline-block rounded-full bg-[#fff5f5] px-2.5 py-0.5 text-xs font-semibold text-[#c13515]">
                      Indisponível — remova para continuar
                    </span>
                  )}
                  {item.status === 'EXCEEDS_STOCK' && (
                    <span className="inline-block rounded-full bg-[#f7f7f7] px-2.5 py-0.5 text-xs font-semibold text-[#c13515]">
                      Estoque reduzido: máximo {item.availableQuantity} unidade(s)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center rounded-full border border-[#dddddd] bg-[#ffffff]">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                      aria-label={`Diminuir quantidade de ${item.productTitle}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-[#222222] transition hover:bg-[#f7f7f7] disabled:opacity-50"
                    >
                      -
                    </button>
                    <span className="min-w-8 text-center text-sm font-medium text-[#222222]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={
                        isBusy ||
                        item.status === 'UNAVAILABLE' ||
                        item.quantity >= item.availableQuantity
                      }
                      onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                      aria-label={`Aumentar quantidade de ${item.productTitle}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-[#222222] transition hover:bg-[#f7f7f7] disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>

                  <div className="w-24 text-right">
                    <p className="text-sm font-semibold text-[#222222]">
                      {formatBrlFromCents(item.lineTotalCents)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => removeItem(item.variantId)}
                    className="text-xs font-medium text-[#c13515] hover:text-[#b32505] hover:underline disabled:opacity-50"
                  >
                    Remover
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <aside className="shadow-float h-fit space-y-5 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6 lg:sticky lg:top-28">
        <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
          Resumo
        </h2>

        {/* Simulador de Frete */}
        <form onSubmit={handleQuoteShipping} className="space-y-2 border-b border-[#ebebeb] pb-4">
          <label htmlFor="cep" className="block text-sm font-medium text-[#6a6a6a]">
            Simular frete (CEP)
          </label>
          <div className="flex gap-2">
            <input
              id="cep"
              name="postalCode"
              autoComplete="postal-code"
              inputMode="numeric"
              placeholder="01001-000"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className="input-field-compact"
            />
            <button
              type="submit"
              disabled={loadingShipping}
              className="btn-secondary-sm shrink-0"
            >
              {loadingShipping ? '...' : 'Calcular'}
            </button>
          </div>
          {shippingError && <p className="text-xs text-[#c13515]">{shippingError}</p>}
          {quotes.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {quotes.map((q) => {
                const isSelected =
                  selectedQuote?.serviceCode === q.serviceCode &&
                  selectedQuote?.provider === q.provider;
                return (
                  <label
                    key={`${q.provider}-${q.serviceCode}`}
                    className={`flex cursor-pointer items-center justify-between rounded-lg border p-2.5 text-xs transition ${
                      isSelected
                        ? 'border-[#222222] bg-[#f7f7f7]'
                        : 'border-[#dddddd] hover:border-[#c1c1c1]'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-[#222222]">
                      <input
                        type="radio"
                        name="shippingQuote"
                        checked={isSelected}
                        onChange={() => setSelectedQuote(q)}
                        className="accent-[#ff385c]"
                      />
                      <span>
                        <strong>{q.serviceName}</strong> ({q.deliveryDays} dia(s))
                      </span>
                    </span>
                    <span className="font-semibold text-[#222222]">
                      {formatBrlFromCents(q.priceCents)}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </form>

        {/* Cupom de Desconto */}
        <form onSubmit={handleApplyCoupon} className="space-y-2 border-b border-[#ebebeb] pb-4">
          <label htmlFor="coupon" className="block text-sm font-medium text-[#6a6a6a]">
            Cupom de desconto
          </label>
          <div className="flex gap-2">
            <input
              id="coupon"
              name="couponCode"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="BEMVINDO10"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="input-field-compact uppercase"
            />
            {appliedCoupon ? (
              <button
                type="button"
                onClick={() => {
                  setAppliedCoupon(null);
                  setCouponCode('');
                }}
                className="btn-secondary-sm shrink-0"
              >
                Remover
              </button>
            ) : (
              <button type="submit" disabled={loadingCoupon} className="btn-secondary-sm shrink-0">
                {loadingCoupon ? '...' : 'Aplicar'}
              </button>
            )}
          </div>
          {couponError && <p className="text-xs text-[#c13515]">{couponError}</p>}
          {appliedCoupon && (
            <p className="text-xs font-medium text-[#222222]">
              Cupom {appliedCoupon.code} aplicado!
            </p>
          )}
        </form>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-[#3f3f3f]">
            <span>Subtotal</span>
            <span>{formatBrlFromCents(cart.subtotalCents)}</span>
          </div>
          {selectedQuote && (
            <div className="flex justify-between text-[#3f3f3f]">
              <span>Frete ({selectedQuote.serviceName})</span>
              <span>{formatBrlFromCents(shippingCents)}</span>
            </div>
          )}
          {discountCents > 0 && (
            <div className="flex justify-between text-[#222222]">
              <span>Desconto</span>
              <span>-{formatBrlFromCents(discountCents)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#dddddd] pt-3 text-base font-semibold text-[#222222]">
            <span>Total Estimado</span>
            <span>{formatBrlFromCents(estimatedTotalCents)}</span>
          </div>
        </div>

        {cart.hasUnavailableItems && (
          <p className="text-xs text-[#c13515]">
            Ajuste ou remova itens indisponíveis antes de prosseguir para o checkout.
          </p>
        )}

        {cart.canCheckout ? (
          <Link href="/checkout" className="btn-primary w-full">
            Finalizar Compra
          </Link>
        ) : (
          <button type="button" disabled className="btn-primary w-full">
            Finalizar Compra
          </button>
        )}
      </aside>
    </div>
  );
}
