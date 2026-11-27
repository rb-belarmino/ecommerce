import Link from 'next/link';
import { ListAdminOrdersUseCase } from '@/modules/orders/application/list-admin-orders.use-case';
import type { OrderStatus } from '@/modules/orders/domain/entities';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';

export const dynamic = 'force-dynamic';

const STATUS_BADGE: Record<OrderStatus, { label: string; className: string }> = {
  PENDING_PAYMENT: { label: 'Aguardando Pagamento', className: 'bg-amber-100 text-amber-800' },
  PAID: { label: 'Pago', className: 'bg-emerald-100 text-emerald-700' },
  PREPARING: { label: 'Em Preparação', className: 'bg-blue-100 text-blue-700' },
  SHIPPED: { label: 'Enviado', className: 'bg-indigo-100 text-indigo-700' },
  DELIVERED: { label: 'Entregue', className: 'bg-slate-200 text-slate-800' },
  CANCELLED: { label: 'Cancelado', className: 'bg-red-100 text-red-700' },
  REFUNDED: { label: 'Estornado', className: 'bg-purple-100 text-purple-700' },
};

function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; search?: string }>;
}) {
  const sp = await searchParams;
  const search = sp.search ?? '';
  const status = Object.keys(STATUS_BADGE).includes(sp.status ?? '')
    ? (sp.status as OrderStatus)
    : undefined;

  const { repository } = createOrdersDeps();
  const result = await new ListAdminOrdersUseCase(repository).execute({
    status,
    search: search || undefined,
    page: 1,
    pageSize: 50,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pedidos</h1>
        <p className="text-sm text-slate-600">
          Acompanhe pagamentos, informe códigos de rastreio e gerencie entregas.
        </p>
      </div>

      <form className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <input
          type="text"
          name="search"
          defaultValue={search}
          placeholder="Buscar por número do pedido, nome ou e-mail..."
          className="min-w-64 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
        <select
          name="status"
          defaultValue={status ?? ''}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        >
          <option value="">Todos os status</option>
          {Object.entries(STATUS_BADGE).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-lg bg-slate-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
        >
          Filtrar
        </button>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Pedido</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {result.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Nenhum pedido encontrado.
                </td>
              </tr>
            ) : (
              result.items.map((order) => {
                const badge = STATUS_BADGE[order.status];
                return (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                      {order.orderNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{order.guestName}</p>
                      <p className="text-xs text-slate-500">{order.guestEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {formatMoney(order.totalCents)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/orders/${order.orderNumber}`}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Gerenciar
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
