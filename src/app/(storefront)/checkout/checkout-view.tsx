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
      <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-12 text-center">
        <h1 className="text-[22px] font-medium tracking-[-0.44px] text-[#222222]">
          Carrinho indisponível para checkout
        </h1>
        <Link href="/cart" className="btn-primary mt-6">
          Voltar para o carrinho
        </Link>
      </div>
    );
  }

  const shippingCents = selectedQuote?.priceCents ?? 0;
  const discountCents = appliedCoupon?.discountCents ?? 0;
  const totalCents = Math.max(0, initialCart.subtotalCents + shippingCents - discountCents);

  return (
    <form
      onSubmit={handlePlaceOrder}
      className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">Finalizar Compra</h1>
          {!user && (
            <Link
              href="/login"
              className="text-sm font-medium text-[#222222] underline underline-offset-2"
            >
              Já tem conta? Entrar
            </Link>
          )}
        </div>

        {submitError && (
          <div
            role="alert"
            className="rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-4 py-3 text-sm text-[#c13515]"
          >
            {submitError}
          </div>
        )}

        {/* Contato */}
        <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
          <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
            1. Seus dados
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="checkout-name" className="block text-sm font-medium text-[#6a6a6a]">
                Nome completo
              </label>
              <input
                id="checkout-name"
                name="name"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="checkout-email" className="block text-sm font-medium text-[#6a6a6a]">
                E-mail
              </label>
              <input
                id="checkout-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field mt-1.5"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="checkout-phone" className="block text-sm font-medium text-[#6a6a6a]">
                WhatsApp (para avisos e rastreamento)
              </label>
              <input
                id="checkout-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="11999999999"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-field mt-1.5"
              />
            </div>
          </div>
        </section>

        {/* Endereço */}
        <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
          <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
            2. Endereço de entrega
          </h2>

          {savedAddresses.length > 0 && (
            <div className="space-y-2">
              {savedAddresses.map((addr) => (
                <label
                  key={addr.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-sm transition ${
                    selectedAddressId === addr.id
                      ? 'border-[#222222] bg-[#f7f7f7]'
                      : 'border-[#dddddd] hover:border-[#c1c1c1]'
                  }`}
                >
                  <input
                    type="radio"
                    name="savedAddress"
                    checked={selectedAddressId === addr.id}
                    onChange={() => setSelectedAddressId(addr.id)}
                    className="accent-[#ff385c]"
                  />
                  <span className="text-[#222222]">
                    <strong>{addr.label}</strong> — {addr.street}, {addr.number} ({addr.city}/
                    {addr.state} · CEP {addr.postalCode})
                  </span>
                </label>
              ))}
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-sm transition ${
                  selectedAddressId === 'NEW'
                    ? 'border-[#222222] bg-[#f7f7f7]'
                    : 'border-[#dddddd] hover:border-[#c1c1c1]'
                }`}
              >
                <input
                  type="radio"
                  name="savedAddress"
                  checked={selectedAddressId === 'NEW'}
                  onChange={() => setSelectedAddressId('NEW')}
                  className="accent-[#ff385c]"
                />
                <span className="text-[#222222]">Usar outro endereço</span>
              </label>
            </div>
          )}

          {selectedAddressId === 'NEW' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                placeholder="Destinatário"
                aria-label="Destinatário"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="input-field"
              />
              <div className="flex gap-2">
                <input
                  placeholder="CEP (01001000)"
                  aria-label="CEP"
                  autoComplete="postal-code"
                  inputMode="numeric"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="input-field"
                />
                <button
                  type="button"
                  onClick={() => quoteShippingForCep(postalCode)}
                  className="btn-secondary-sm shrink-0 self-center"
                >
                  Cotar
                </button>
              </div>
              <input
                placeholder="Rua / Avenida"
                aria-label="Rua ou Avenida"
                autoComplete="address-line1"
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className="input-field sm:col-span-2"
              />
              <input
                placeholder="Número"
                aria-label="Número"
                required
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className="input-field"
              />
              <input
                placeholder="Complemento (opcional)"
                aria-label="Complemento"
                autoComplete="address-line2"
                value={complement}
                onChange={(e) => setComplement(e.target.value)}
                className="input-field"
              />
              <input
                placeholder="Bairro"
                aria-label="Bairro"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="input-field"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  placeholder="Cidade"
                  aria-label="Cidade"
                  autoComplete="address-level2"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="input-field col-span-2"
                />
                <input
                  placeholder="UF"
                  aria-label="UF"
                  autoComplete="address-level1"
                  required
                  maxLength={2}
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="input-field uppercase"
                />
              </div>
            </div>
          )}
        </section>

        {/* Frete */}
        <section className="space-y-3 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
          <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
            3. Opção de envio
          </h2>
          {loadingShipping && <p className="text-sm text-[#6a6a6a]">Calculando frete...</p>}
          {shippingError && <p className="text-sm text-[#c13515]">{shippingError}</p>}
          {quotes.length === 0 && !loadingShipping && (
            <p className="text-sm text-[#6a6a6a]">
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
                  className={`flex cursor-pointer items-center justify-between rounded-lg border p-3.5 text-sm transition ${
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
                      <strong>{q.serviceName}</strong> — {q.deliveryDays} dia(s) úteis
                    </span>
                  </span>
                  <span className="font-semibold text-[#222222]">
                    {formatBrlFromCents(q.priceCents)}
                  </span>
                </label>
              );
            })}
          </div>
        </section>
      </div>

      {/* Resumo */}
      <aside className="shadow-float h-fit space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6 lg:sticky lg:top-28">
        <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
          Resumo do Pedido
        </h2>

        <div className="space-y-2 border-b border-[#ebebeb] pb-3 text-sm text-[#3f3f3f]">
          {initialCart.items.map((item) => (
            <div key={item.variantId} className="flex justify-between gap-2">
              <span>
                {item.quantity}x {item.productTitle}
              </span>
              <span className="font-medium text-[#222222]">
                {formatBrlFromCents(item.lineTotalCents)}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-2 border-b border-[#ebebeb] pb-3">
          <div className="flex gap-2">
            <input
              placeholder="Cupom (ex.: BEMVINDO10)"
              aria-label="Cupom de desconto"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="input-field-compact uppercase"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="btn-secondary-sm shrink-0"
            >
              Aplicar
            </button>
          </div>
          {couponError && <p className="text-xs text-[#c13515]">{couponError}</p>}
          {appliedCoupon && (
            <p className="text-xs font-medium text-[#222222]">
              Cupom {appliedCoupon.code} aplicado!
            </p>
          )}
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-[#3f3f3f]">
            <span>Subtotal</span>
            <span>{formatBrlFromCents(initialCart.subtotalCents)}</span>
          </div>
          <div className="flex justify-between text-[#3f3f3f]">
            <span>Frete</span>
            <span>{formatBrlFromCents(shippingCents)}</span>
          </div>
          {discountCents > 0 && (
            <div className="flex justify-between text-[#222222]">
              <span>Desconto</span>
              <span>-{formatBrlFromCents(discountCents)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#dddddd] pt-3 text-base font-semibold text-[#222222]">
            <span>Total</span>
            <span>{formatBrlFromCents(totalCents)}</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || !selectedQuote}
          className="btn-primary w-full"
        >
          {submitting ? 'Criando pedido...' : 'Confirmar Pedido'}
        </button>
      </aside>
    </form>
  );
}
