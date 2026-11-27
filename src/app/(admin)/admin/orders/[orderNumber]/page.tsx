import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';
import { GetOrderPaymentsUseCase } from '@/modules/payments/application/get-order-payments.use-case';
import { createPaymentsDeps } from '@/modules/payments/infrastructure/payments-container';
import { AdminOrderActions } from './order-actions';

export const dynamic = 'force-dynamic';

function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const { repository } = createOrdersDeps();
  const order = await repository.findByOrderNumber(orderNumber);
  if (!order) {
    notFound();
  }

  const paymentsDeps = createPaymentsDeps();
  const payments = await new GetOrderPaymentsUseCase(paymentsDeps.repository).execute(
    order.id,
  );
  const requiresManualRefund =
    order.status === 'CANCELLED' &&
    payments.some((p) => p.status === 'APPROVED') &&
    !payments.some((p) => p.status === 'REFUNDED');

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/orders" className="text-xs text-slate-500 hover:underline">
          &larr; Voltar para pedidos
        </Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-slate-900">
            Pedido <span className="font-mono">{order.orderNumber}</span>
          </h1>
          <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-800">
            Status atual: {order.status}
          </span>
        </div>
      </div>

      <AdminOrderActions
        orderNumber={order.orderNumber}
        currentStatus={order.status}
        initialTrackingCode={order.trackingCode}
        initialRequiresManualRefund={requiresManualRefund}
      />

      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Cliente &amp; Entrega</h2>
          <div className="mt-3 space-y-1 text-sm text-slate-700">
            <p>
              <strong>Nome:</strong> {order.guestName}
            </p>
            <p>
              <strong>E-mail:</strong> {order.guestEmail}
            </p>
            {order.guestPhone && (
              <p>
                <strong>Telefone:</strong> {order.guestPhone}
              </p>
            )}
            <p className="pt-2">
              <strong>Endereço:</strong> {order.shippingStreet}, {order.shippingNumber}
              {order.shippingComplement ? ` (${order.shippingComplement})` : ''} —{' '}
              {order.shippingNeighborhood}, {order.shippingCity}/{order.shippingState} — CEP{' '}
              {order.shippingPostalCode}
            </p>
            <p>
              <strong>Frete:</strong> {order.shippingProvider} ({order.shippingService}) —{' '}
              {formatMoney(order.shippingCents)}
            </p>
            {order.trackingCode && (
              <p>
                <strong>Código de Rastreio:</strong>{' '}
                <span className="font-mono font-semibold">{order.trackingCode}</span>
              </p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Resumo Financeiro &amp; Pagamentos</h2>
          <div className="mt-3 space-y-1 text-sm text-slate-700">
            <p>Subtotal: {formatMoney(order.subtotalCents)}</p>
            <p>Frete: {formatMoney(order.shippingCents)}</p>
            <p>Desconto: -{formatMoney(order.discountCents)}</p>
            <p className="pt-1 text-base font-bold text-slate-900">
              Total: {formatMoney(order.totalCents)}
            </p>
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-xs font-semibold uppercase text-slate-500">Transações</p>
            {payments.length === 0 ? (
              <p className="mt-1 text-xs text-slate-500">Nenhuma transação iniciada.</p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-xs">
                {payments.map((p) => (
                  <li key={p.id} className="flex justify-between rounded bg-slate-50 px-2.5 py-1.5">
                    <span>
                      {p.method} ({p.provider})
                    </span>
                    <span className="font-semibold">{p.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Itens do Pedido</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-2 pr-4">Produto</th>
                <th className="py-2 pr-4">SKU</th>
                <th className="py-2 pr-4">Qtd</th>
                <th className="py-2 pr-4">Unitário</th>
                <th className="py-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 pr-4">
                    <p className="font-medium text-slate-900">{item.productTitle}</p>
                    {item.attributesSummary && (
                      <p className="text-xs text-slate-500">{item.attributesSummary}</p>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{item.sku}</td>
                  <td className="py-2.5 pr-4">{item.quantity}</td>
                  <td className="py-2.5 pr-4">{formatMoney(item.unitPriceCents)}</td>
                  <td className="py-2.5 text-right font-medium">
                    {formatMoney(item.lineTotalCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
