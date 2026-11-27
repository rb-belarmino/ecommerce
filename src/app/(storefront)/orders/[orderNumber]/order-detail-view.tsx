'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Order } from '@/modules/orders/domain/entities';
import { formatBrlFromCents } from '@/shared/utils/money';

export function OrderDetailView({
  initialOrder,
  guestToken,
}: {
  initialOrder: Order;
  guestToken: string | null;
}) {
  const [order, setOrder] = useState(initialOrder);
  const [password, setPassword] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [claiming, setClaiming] = useState(false);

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
          <p className="text-xs font-medium uppercase text-slate-500">Pedido confirmado</p>
          <h1 className="text-2xl font-bold text-slate-900">{order.orderNumber}</h1>
        </div>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          {order.status}
        </span>
      </div>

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
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2 text-sm">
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

        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2 text-sm">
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
    </div>
  );
}
