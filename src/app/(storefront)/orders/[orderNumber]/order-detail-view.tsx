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
    <div className="mx-auto max-w-[1080px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6a6a6a]">Pedido</p>
          <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">
            {order.orderNumber}
          </h1>
        </div>
        <span className="rounded-full border border-[#dddddd] bg-[#f7f7f7] px-3.5 py-1.5 text-xs font-semibold text-[#222222]">
          {order.status}
        </span>
      </div>

      {/* Pagamento */}
      {order.status === 'PENDING_PAYMENT' && (
        <section className="shadow-float space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
          <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
            Pagamento
          </h2>
          <p className="text-sm text-[#3f3f3f]">
            Escolha como deseja pagar o valor de{' '}
            <strong className="text-[#222222]">{formatBrlFromCents(order.totalCents)}</strong>:
          </p>

          {payError && (
            <div
              role="alert"
              className="rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-3 py-2 text-sm text-[#c13515]"
            >
              {payError}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={payingMethod !== null}
              onClick={() => handleStartPayment('PIX')}
              className="btn-primary"
            >
              {payingMethod === 'PIX' ? 'Gerando Pix...' : 'Pagar com Pix'}
            </button>
            <button
              type="button"
              disabled={payingMethod !== null}
              onClick={() => handleStartPayment('CHECKOUT_PRO')}
              className="btn-secondary"
            >
              {payingMethod === 'CHECKOUT_PRO'
                ? 'Abrindo Checkout...'
                : 'Pagar com Cartão / Boleto (Mercado Pago)'}
            </button>
          </div>

          {activePayment?.method === 'PIX' && activePayment.pixCopyPaste && (
            <div className="mt-4 grid gap-4 rounded-[14px] border border-[#dddddd] bg-[#f7f7f7] p-5 sm:grid-cols-[200px_1fr] sm:items-center">
              {activePayment.pixQrCodeBase64 && (
                <div className="flex justify-center rounded-lg border border-[#dddddd] bg-[#ffffff] p-2">
                  <img
                    src={activePayment.pixQrCodeBase64}
                    alt="QR Code Pix"
                    className="h-44 w-44"
                  />
                </div>
              )}
              <div className="space-y-3">
                <p className="text-sm font-semibold text-[#222222]">
                  Escaneie o QR Code ou copie o código Pix:
                </p>
                <textarea
                  readOnly
                  rows={3}
                  value={activePayment.pixCopyPaste}
                  className="input-field font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleCopyPix(activePayment.pixCopyPaste!)}
                  className="btn-secondary-sm"
                >
                  {copiedPix ? 'Código copiado!' : 'Copiar código Pix'}
                </button>
              </div>
            </div>
          )}

          {activePayment?.method === 'CHECKOUT_PRO' && activePayment.checkoutUrl && (
            <div className="mt-4 rounded-[14px] border border-[#dddddd] bg-[#f7f7f7] p-5 text-sm">
              <p className="font-medium text-[#222222]">
                Link de pagamento com Cartão de Crédito, Débito ou Boleto pronto:
              </p>
              <a
                href={activePayment.checkoutUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-primary-sm mt-3"
              >
                Ir para pagamento seguro
              </a>
            </div>
          )}
        </section>
      )}

      {/* Convite pós-compra de 1 clique para visitante */}
      {!order.userId && !claimSuccess && (
        <div className="rounded-[14px] border border-[#dddddd] bg-[#f7f7f7] p-6">
          <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
            Quer acompanhar seu pedido e salvar seu endereço?
          </h2>
          <p className="mt-1.5 text-sm text-[#3f3f3f]">
            Seus dados ({order.guestEmail}) já estão preenchidos. Crie apenas uma senha para
            ativar sua conta:
          </p>

          <form onSubmit={handleClaimAccount} className="mt-4 space-y-3">
            {claimError && (
              <p className="rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-3 py-2 text-xs text-[#c13515]">
                {claimError}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="Crie uma senha (mín. 8 caracteres)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field flex-1"
              />
              <button type="submit" disabled={claiming} className="btn-primary shrink-0">
                {claiming ? 'Criando...' : 'Ativar conta'}
              </button>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#3f3f3f]">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="h-4 w-4 accent-[#ff385c]"
              />
              Quero receber novidades e ofertas por e-mail e WhatsApp.
            </label>
          </form>
        </div>
      )}

      {claimSuccess && (
        <div className="rounded-[14px] border border-[#dddddd] bg-[#f7f7f7] p-4 text-sm text-[#222222]">
          Conta ativada com sucesso e pedido vinculado!{' '}
          <Link href="/account" className="font-semibold text-[#ff385c] underline">
            Acessar Minha Conta
          </Link>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6 text-sm">
          <h2 className="text-base font-semibold text-[#222222]">Entrega</h2>
          <p className="font-medium text-[#222222]">{order.shippingRecipientName}</p>
          <p className="text-[#3f3f3f]">
            {order.shippingStreet}, {order.shippingNumber} — {order.shippingNeighborhood}
          </p>
          <p className="text-[#3f3f3f]">
            {order.shippingCity}/{order.shippingState} · CEP {order.shippingPostalCode}
          </p>
          <p className="pt-2 text-xs text-[#6a6a6a]">
            Frete: {order.shippingService} ({order.shippingDeliveryDays} dia(s) úteis)
          </p>
        </div>

        <div className="space-y-2 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6 text-sm">
          <h2 className="text-base font-semibold text-[#222222]">Resumo Financeiro</h2>
          <div className="flex justify-between text-[#3f3f3f]">
            <span>Subtotal</span>
            <span>{formatBrlFromCents(order.subtotalCents)}</span>
          </div>
          <div className="flex justify-between text-[#3f3f3f]">
            <span>Frete</span>
            <span>{formatBrlFromCents(order.shippingCents)}</span>
          </div>
          {order.discountCents > 0 && (
            <div className="flex justify-between text-[#222222]">
              <span>Desconto ({order.couponCode})</span>
              <span>-{formatBrlFromCents(order.discountCents)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#dddddd] pt-3 text-base font-semibold text-[#222222]">
            <span>Total</span>
            <span>{formatBrlFromCents(order.totalCents)}</span>
          </div>
        </div>
      </div>

      <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
        <h2 className="mb-4 text-base font-semibold text-[#222222]">Itens do Pedido</h2>
        <div className="divide-y divide-[#ebebeb] text-sm">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-3.5">
              <div>
                <p className="font-medium text-[#222222]">{item.productTitle}</p>
                {item.attributesSummary && (
                  <p className="text-xs text-[#6a6a6a]">{item.attributesSummary}</p>
                )}
                <p className="text-xs font-mono text-[#6a6a6a]">
                  SKU: {item.sku} · Qtd: {item.quantity}
                </p>
              </div>
              <p className="font-semibold text-[#222222]">
                {formatBrlFromCents(item.lineTotalCents)}
              </p>
            </div>
          ))}
        </div>
      </div>

      {payments.length > 0 && (
        <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
          <h2 className="mb-3 text-base font-semibold text-[#222222]">Histórico de Pagamentos</h2>
          <div className="divide-y divide-[#ebebeb] text-xs text-[#3f3f3f]">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2.5">
                <span>
                  {p.provider} · {p.method} ({p.externalPaymentId})
                </span>
                <span className="font-semibold text-[#222222]">{p.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
