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
      <div className="border-b border-[#ebebeb] pb-4">
        <Link href="/admin/orders" className="text-xs text-[#6a6a6a] hover:text-[#222222] hover:underline">
          &larr; Voltar para pedidos
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">
            Pedido <span className="font-mono">{order.orderNumber}</span>
          </h1>
          <span className="rounded-full border border-[#dddddd] bg-[#f7f7f7] px-3.5 py-1 text-xs font-semibold text-[#222222]">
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
        <section className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
          <h2 className="text-base font-semibold text-[#222222]">Cliente &amp; Entrega</h2>
          <div className="mt-3 space-y-1.5 text-sm text-[#3f3f3f]">
            <p>
              <strong className="text-[#222222]">Nome:</strong> {order.guestName}
            </p>
            <p>
              <strong className="text-[#222222]">E-mail:</strong> {order.guestEmail}
            </p>
            {order.guestPhone && (
              <p>
                <strong className="text-[#222222]">Telefone:</strong> {order.guestPhone}
              </p>
            )}
            <p className="pt-2">
              <strong className="text-[#222222]">Endereço:</strong> {order.shippingStreet},{' '}
              {order.shippingNumber}
              {order.shippingComplement ? ` (${order.shippingComplement})` : ''} —{' '}
              {order.shippingNeighborhood}, {order.shippingCity}/{order.shippingState} — CEP{' '}
              {order.shippingPostalCode}
            </p>
            <p>
              <strong className="text-[#222222]">Frete:</strong> {order.shippingProvider} (
              {order.shippingService}) — {formatMoney(order.shippingCents)}
            </p>
            {order.trackingCode && (
              <p>
                <strong className="text-[#222222]">Código de Rastreio:</strong>{' '}
                <span className="font-mono font-semibold text-[#222222]">{order.trackingCode}</span>
              </p>
            )}
          </div>
        </section>

        <section className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
          <h2 className="text-base font-semibold text-[#222222]">
            Resumo Financeiro &amp; Pagamentos
          </h2>
          <div className="mt-3 space-y-1.5 text-sm text-[#3f3f3f]">
            <p>Subtotal: {formatMoney(order.subtotalCents)}</p>
            <p>Frete: {formatMoney(order.shippingCents)}</p>
            <p>Desconto: -{formatMoney(order.discountCents)}</p>
            <p className="pt-1 text-base font-semibold text-[#222222]">
              Total: {formatMoney(order.totalCents)}
            </p>
          </div>
          <div className="mt-4 border-t border-[#ebebeb] pt-3">
            <p className="text-xs font-semibold uppercase text-[#6a6a6a]">Transações</p>
            {payments.length === 0 ? (
              <p className="mt-1 text-xs text-[#6a6a6a]">Nenhuma transação iniciada.</p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-xs">
                {payments.map((p) => (
                  <li
                    key={p.id}
                    className="flex justify-between rounded-lg bg-[#f7f7f7] px-3 py-2 text-[#222222]"
                  >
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

      <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
        <h2 className="text-base font-semibold text-[#222222]">Itens do Pedido</h2>
        <div
          tabIndex={0}
          role="region"
          aria-label="Itens do pedido"
          className="table-wrapper"
        >
          <table className="text-left text-sm">
            <thead className="text-xs">
              <tr>
                <th className="px-4 py-3">Produto</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Qtd</th>
                <th className="px-4 py-3">Unitário</th>
                <th className="px-4 py-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#222222]">{item.productTitle}</p>
                    {item.attributesSummary && (
                      <p className="text-xs text-[#6a6a6a]">{item.attributesSummary}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#6a6a6a]">{item.sku}</td>
                  <td className="px-4 py-3 text-[#222222]">{item.quantity}</td>
                  <td className="px-4 py-3 text-[#3f3f3f]">{formatMoney(item.unitPriceCents)}</td>
                  <td className="px-4 py-3 text-right font-medium text-[#222222]">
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
