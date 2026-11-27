'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCart } from '@/app/(storefront)/_components/cart-provider';
import type { CartSummary } from '@/modules/cart/domain/entities';
import type { AppliedCouponResult } from '@/modules/coupons/domain/entities';
import type { CustomerAddress, CustomerUser } from '@/modules/customers/domain/entities';
import type { Order } from '@/modules/orders/domain/entities';
import type { ShippingQuote } from '@/modules/shipping/domain/entities';
import { formatBrlFromCents } from '@/shared/utils/money';

interface CheckoutViewProps {
  initialCart: CartSummary;
  user: CustomerUser | null;
  savedAddresses: CustomerAddress[];
}

export function CheckoutView({ initialCart, user, savedAddresses }: CheckoutViewProps) {
  const router = useRouter();
  const { refreshCart } = useCart();

  const defaultAddr = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');

  const [selectedAddressId, setSelectedAddressId] = useState<string>(defaultAddr?.id ?? 'NEW');
  const [recipientName, setRecipientName] = useState(user?.name ?? '');
  const [postalCode, setPostalCode] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');

  const [quotes, setQuotes] = useState<ShippingQuote[]>([]);
  const [selectedQuote, setSelectedQuote] = useState<ShippingQuote | null>(null);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [loadingShipping, setLoadingShipping] = useState(false);

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponResult | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const activeCep =
    selectedAddressId !== 'NEW'
      ? savedAddresses.find((a) => a.id === selectedAddressId)?.postalCode ?? ''
      : postalCode;

  async function quoteShippingForCep(cep: string) {
    const clean = cep.replace(/\D/g, '');
    if (clean.length !== 8 || initialCart.items.length === 0) return;

    setLoadingShipping(true);
    setShippingError(null);
    try {
      const res = await fetch('/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postalCode: clean,
          items: initialCart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        }),
      });
      const json = (await res.json()) as {
        data?: { quotes: ShippingQuote[] };
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setShippingError(json.error?.message ?? 'Erro ao cotar frete.');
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

  useEffect(() => {
    if (activeCep.replace(/\D/g, '').length === 8) {
      void quoteShippingForCep(activeCep);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAddressId]);

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    setCouponError(null);
    const res = await fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: couponCode, subtotalCents: initialCart.subtotalCents }),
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
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedQuote) {
      setSubmitError('Calcule e selecione uma opção de frete antes de finalizar.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload = {
        contact: { name, email, phone: phone.trim() || null },
        ...(selectedAddressId !== 'NEW'
          ? { addressId: selectedAddressId }
          : {
              address: {
                recipientName: recipientName || name,
                postalCode,
                street,
                number,
                complement: complement.trim() || null,
                neighborhood,
                city,
                state,
              },
            }),
        shipping: {
          provider: selectedQuote.provider,
          serviceCode: selectedQuote.serviceCode,
        },
        couponCode: appliedCoupon?.code ?? null,
      };

      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { data?: Order; error?: { message?: string } };
      if (!res.ok || !json.data) {
        setSubmitError(json.error?.message ?? 'Não foi possível concluir o pedido.');
        return;
      }

      await refreshCart();
      router.push(`/orders/${json.data.orderNumber}`);
    } finally {
      setSubmitting(false);
    }
  }

  if (!initialCart.canCheckout || initialCart.items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Carrinho indisponível para checkout</h1>
        <Link
          href="/cart"
          className="mt-4 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Voltar para o carrinho
        </Link>
      </div>
    );
  }

  const shippingCents = selectedQuote?.priceCents ?? 0;
  const discountCents = appliedCoupon?.discountCents ?? 0;
  const totalCents = Math.max(0, initialCart.subtotalCents + shippingCents - discountCents);

  return (
    <form onSubmit={handlePlaceOrder} className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Finalizar Compra</h1>
          {!user && (
            <Link href="/login" className="text-xs font-medium text-slate-600 hover:underline">
              Já tem conta? Entrar
            </Link>
          )}
        </div>

        {submitError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {submitError}
          </div>
        )}

        {/* Contato */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">1. Seus dados</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Nome completo</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">E-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700">
                WhatsApp (para avisos e rastreamento)
              </label>
              <input
                type="tel"
                placeholder="11999999999"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Endereço */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">2. Endereço de entrega</h2>

          {savedAddresses.length > 0 && (
            <div className="space-y-2">
              {savedAddresses.map((addr) => (
                <label
                  key={addr.id}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm"
                >
                  <input
                    type="radio"
                    name="savedAddress"
                    checked={selectedAddressId === addr.id}
                    onChange={() => setSelectedAddressId(addr.id)}
                  />
                  <span>
                    <strong>{addr.label}</strong> — {addr.street}, {addr.number} ({addr.city}/
                    {addr.state} · CEP {addr.postalCode})
                  </span>
                </label>
              ))}
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm">
                <input
                  type="radio"
                  name="savedAddress"
                  checked={selectedAddressId === 'NEW'}
                  onChange={() => setSelectedAddressId('NEW')}
                />
                <span>Usar outro endereço</span>
              </label>
            </div>
          )}

          {selectedAddressId === 'NEW' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                placeholder="Destinatário"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  placeholder="CEP (01001000)"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => quoteShippingForCep(postalCode)}
                  className="shrink-0 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white"
                >
                  Cotar
                </button>
              </div>
              <input
                placeholder="Rua / Avenida"
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Número"
                required
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Complemento (opcional)"
                value={complement}
                onChange={(e) => setComplement(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Bairro"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  placeholder="Cidade"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="UF"
                  required
                  maxLength={2}
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
                />
              </div>
            </div>
          )}
        </section>

        {/* Frete */}
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">3. Opção de envio</h2>
          {loadingShipping && <p className="text-sm text-slate-500">Calculando frete...</p>}
          {shippingError && <p className="text-sm text-rose-600">{shippingError}</p>}
          {quotes.length === 0 && !loadingShipping && (
            <p className="text-sm text-slate-500">
              Informe seu CEP acima e clique em Cotar para ver as opções de frete.
            </p>
          )}
          <div className="space-y-2">
            {quotes.map((q) => {
              const isSelected =
                selectedQuote?.provider === q.provider &&
                selectedQuote?.serviceCode === q.serviceCode;
              return (
                <label
                  key={`${q.provider}-${q.serviceCode}`}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border p-3 text-sm ${
                    isSelected ? 'border-slate-900 bg-slate-50' : 'border-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="shippingQuote"
                      checked={isSelected}
                      onChange={() => setSelectedQuote(q)}
                    />
                    <span>
                      <strong>{q.serviceName}</strong> — {q.deliveryDays} dia(s) úteis
                    </span>
                  </span>
                  <span className="font-semibold">{formatBrlFromCents(q.priceCents)}</span>
                </label>
              );
            })}
          </div>
        </section>
      </div>

      {/* Resumo */}
      <aside className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Resumo do Pedido</h2>

        <div className="space-y-2 border-b border-slate-200 pb-3 text-xs text-slate-600">
          {initialCart.items.map((item) => (
            <div key={item.variantId} className="flex justify-between">
              <span>
                {item.quantity}x {item.productTitle}
              </span>
              <span className="font-medium">{formatBrlFromCents(item.lineTotalCents)}</span>
            </div>
          ))}
        </div>

        <div className="space-y-2 border-b border-slate-200 pb-3">
          <div className="flex gap-2">
            <input
              placeholder="Cupom (ex.: BEMVINDO10)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs uppercase"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="shrink-0 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Aplicar
            </button>
          </div>
          {couponError && <p className="text-xs text-rose-600">{couponError}</p>}
          {appliedCoupon && (
            <p className="text-xs text-emerald-700">Cupom {appliedCoupon.code} aplicado!</p>
          )}
        </div>

        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{formatBrlFromCents(initialCart.subtotalCents)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Frete</span>
            <span>{formatBrlFromCents(shippingCents)}</span>
          </div>
          {discountCents > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Desconto</span>
              <span>-{formatBrlFromCents(discountCents)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
            <span>Total</span>
            <span>{formatBrlFromCents(totalCents)}</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || !selectedQuote}
          className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-500"
        >
          {submitting ? 'Criando pedido...' : 'Confirmar Pedido'}
        </button>
      </aside>
    </form>
  );
}
