'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Order } from '@/modules/orders/domain/entities';
import type { PaymentMethod, PaymentTransaction } from '@/modules/payments/domain/entities';
import { formatBrlFromCents } from '@/shared/utils/money';

export function OrderDetailView({
  initialOrder,
  initialPayments,
  guestToken,
}: {
  initialOrder: Order;
  initialPayments: PaymentTransaction[];
  guestToken: string | null;
}) {
  const [order, setOrder] = useState(initialOrder);
  const [payments, setPayments] = useState<PaymentTransaction[]>(initialPayments);
  const [activePayment, setActivePayment] = useState<PaymentTransaction | null>(
    initialPayments[0] ?? null,
  );
  const [payingMethod, setPayingMethod] = useState<PaymentMethod | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);

  const [password, setPassword] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [claiming, setClaiming] = useState(false);

  async function handleStartPayment(method: PaymentMethod) {
    setPayingMethod(method);
    setPayError(null);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: order.orderNumber,
          method,
          token: guestToken ?? undefined,
        }),
      });
      const json = (await res.json()) as {
        data?: PaymentTransaction;
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setPayError(json.error?.message ?? 'Não foi possível iniciar o pagamento.');
        return;
      }
      setActivePayment(json.data);
      setPayments((prev) =>
        prev.some((p) => p.id === json.data!.id) ? prev : [json.data!, ...prev],
      );
    } finally {
      setPayingMethod(null);
    }
  }

  async function handleCopyPix(code: string) {
    await navigator.clipboard.writeText(code);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2500);
  }

  async function handleClaimAccount(e: React.FormEvent) {
    e.preventDefault();
    setClaiming(true);
    setClaimError(null);
    try {
      const res = await fetch(`/api/orders/${order.orderNumber}/claim-account`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: guestToken ?? undefined,
          password,
          marketingOptIn,
        }),
      });
      const json = (await res.json()) as {
        data?: { order: Order };
        error?: { code?: string; message?: string };
      };
      if (!res.ok || !json.data) {
        if (json.error?.code === 'CONFLICT') {
          setClaimError('Este e-mail já possui uma conta. Faça login para acessar seus pedidos.');
        } else {
          setClaimError(json.error?.message ?? 'Não foi possível criar sua conta.');
        }
        return;
      }
      setOrder(json.data.order);
      setClaimSuccess(true);
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <p className="text-xs font-medium uppercase text-slate-500">Pedido</p>
          <h1 className="text-2xl font-bold text-slate-900">{order.orderNumber}</h1>
        </div>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          {order.status}
        </span>
      </div>

      {/* Pagamento (Spec 007) */}
      {order.status === 'PENDING_PAYMENT' && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Pagamento</h2>
          <p className="text-sm text-slate-600">
            Escolha como deseja pagar o valor de{' '}
            <strong>{formatBrlFromCents(order.totalCents)}</strong>:
          </p>

          {payError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {payError}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={payingMethod !== null}
              onClick={() => handleStartPayment('PIX')}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {payingMethod === 'PIX' ? 'Gerando Pix...' : 'Pagar com Pix'}
            </button>
            <button
              type="button"
              disabled={payingMethod !== null}
              onClick={() => handleStartPayment('CHECKOUT_PRO')}
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {payingMethod === 'CHECKOUT_PRO'
                ? 'Abrindo Checkout...'
                : 'Pagar com Cartão / Boleto (Mercado Pago)'}
            </button>
          </div>

          {activePayment?.method === 'PIX' && activePayment.pixCopyPaste && (
            <div className="mt-4 grid gap-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 sm:grid-cols-[200px_1fr] sm:items-center">
              {activePayment.pixQrCodeBase64 && (
                <div className="flex justify-center rounded-lg bg-white p-2 border border-emerald-100">
                  <img
                    src={activePayment.pixQrCodeBase64}
                    alt="QR Code Pix"
                    className="h-44 w-44"
                  />
                </div>
              )}
              <div className="space-y-3">
                <p className="text-sm font-semibold text-slate-900">
                  Escaneie o QR Code ou copie o código Pix:
                </p>
                <textarea
                  readOnly
                  rows={3}
                  value={activePayment.pixCopyPaste}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-mono text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => handleCopyPix(activePayment.pixCopyPaste!)}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {copiedPix ? 'Código copiado!' : 'Copiar código Pix'}
                </button>
              </div>
            </div>
          )}

          {activePayment?.method === 'CHECKOUT_PRO' && activePayment.checkoutUrl && (
            <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm">
              <p className="font-medium text-slate-900">
                Link de pagamento com Cartão de Crédito, Débito ou Boleto pronto:
              </p>
              <a
                href={activePayment.checkoutUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
              >
                Ir para pagamento seguro
              </a>
            </div>
          )}
        </section>
      )}

      {/* Convite pós-compra de 1 clique para visitante (Spec 006 US3) */}
      {!order.userId && !claimSuccess && (
        <div className="rounded-xl border border-slate-300 bg-slate-900 p-6 text-white">
          <h2 className="text-lg font-semibold">
            Quer acompanhar seu pedido e salvar seu endereço?
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Seus dados ({order.guestEmail}) já estão preenchidos. Crie apenas uma senha para
            ativar sua conta:
          </p>

          <form onSubmit={handleClaimAccount} className="mt-4 space-y-3">
            {claimError && (
              <p className="rounded-lg bg-rose-900/60 px-3 py-2 text-xs text-rose-200">
                {claimError}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="password"
                required
                minLength={8}
                placeholder="Crie uma senha (mín. 8 caracteres)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="flex-1 rounded-lg bg-white px-3 py-2 text-sm text-slate-900"
              />
              <button
                type="submit"
                disabled={claiming}
                className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {claiming ? 'Criando...' : 'Ativar conta'}
              </button>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
              />
              Quero receber novidades e ofertas por e-mail e WhatsApp.
            </label>
          </form>
        </div>
      )}

      {claimSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          Conta ativada com sucesso e pedido vinculado!{' '}
          <Link href="/account" className="font-semibold underline">
            Acessar Minha Conta
          </Link>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-6 text-sm">
          <h2 className="font-semibold text-slate-900">Entrega</h2>
          <p>{order.shippingRecipientName}</p>
          <p className="text-slate-600">
            {order.shippingStreet}, {order.shippingNumber} — {order.shippingNeighborhood}
          </p>
          <p className="text-slate-600">
            {order.shippingCity}/{order.shippingState} · CEP {order.shippingPostalCode}
          </p>
          <p className="pt-2 text-xs text-slate-500">
            Frete: {order.shippingService} ({order.shippingDeliveryDays} dia(s) úteis)
          </p>
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-6 text-sm">
          <h2 className="font-semibold text-slate-900">Resumo Financeiro</h2>
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{formatBrlFromCents(order.subtotalCents)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Frete</span>
            <span>{formatBrlFromCents(order.shippingCents)}</span>
          </div>
          {order.discountCents > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Desconto ({order.couponCode})</span>
              <span>-{formatBrlFromCents(order.discountCents)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
            <span>Total</span>
            <span>{formatBrlFromCents(order.totalCents)}</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 font-semibold text-slate-900">Itens do Pedido</h2>
        <div className="divide-y divide-slate-200 text-sm">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium text-slate-900">{item.productTitle}</p>
                {item.attributesSummary && (
                  <p className="text-xs text-slate-500">{item.attributesSummary}</p>
                )}
                <p className="text-xs font-mono text-slate-400">
                  SKU: {item.sku} · Qtd: {item.quantity}
                </p>
              </div>
              <p className="font-semibold text-slate-900">
                {formatBrlFromCents(item.lineTotalCents)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {payments.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-3 font-semibold text-slate-900">Histórico de Pagamentos</h2>
          <div className="divide-y divide-slate-200 text-xs text-slate-600">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2">
                <span>
                  {p.provider} · {p.method} ({p.externalPaymentId})
                </span>
                <span className="font-semibold">{p.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
