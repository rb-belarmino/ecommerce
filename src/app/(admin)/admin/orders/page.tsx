import Link from 'next/link';
import { ListAdminOrdersUseCase } from '@/modules/orders/application/list-admin-orders.use-case';
import type { OrderStatus } from '@/modules/orders/domain/entities';
import { createOrdersDeps } from '@/modules/orders/infrastructure/orders-container';

export const dynamic = 'force-dynamic';

const STATUS_BADGE: Record<OrderStatus, { label: string; className: string }> = {
  PENDING_PAYMENT: { label: 'Aguardando Pagamento', className: 'bg-[#f7f7f7] text-[#6a6a6a]' },
  PAID: { label: 'Pago', className: 'bg-[#222222] text-[#ffffff]' },
  PREPARING: { label: 'Em Preparação', className: 'bg-[#f7f7f7] text-[#222222]' },
  SHIPPED: { label: 'Enviado', className: 'bg-[#f7f7f7] text-[#222222]' },
  DELIVERED: { label: 'Entregue', className: 'bg-[#222222] text-[#ffffff]' },
  CANCELLED: { label: 'Cancelado', className: 'bg-[#fff5f5] text-[#c13515]' },
  REFUNDED: { label: 'Estornado', className: 'bg-[#fff5f5] text-[#c13515]' },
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
    <div className="space-y-6">
      <div className="border-b border-[#ebebeb] pb-4">
        <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">Pedidos</h1>
        <p className="text-sm text-[#6a6a6a]">
          Acompanhe pagamentos, informe códigos de rastreio e gerencie entregas.
        </p>
      </div>

      <search>
        <form className="flex flex-wrap gap-2 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-3">
          <input
            type="text"
            name="search"
            defaultValue={search}
            aria-label="Buscar pedidos"
            placeholder="Buscar por número do pedido, nome ou e-mail..."
            className="input-field-compact min-w-64 flex-1"
          />
          <select
            name="status"
            defaultValue={status ?? ''}
            aria-label="Filtrar por status"
            className="input-field-compact w-auto"
          >
            <option value="">Todos os status</option>
            {Object.entries(STATUS_BADGE).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-secondary-sm">
            Filtrar
          </button>
        </form>
      </search>

      <div
        tabIndex={0}
        role="region"
        aria-label="Lista de pedidos"
        className="table-wrapper"
      >
        <table className="text-left text-sm">
          <thead className="text-xs">
            <tr>
              <th className="px-4 py-3">Pedido</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {result.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#6a6a6a]">
                  Nenhum pedido encontrado.
                </td>
              </tr>
            ) : (
              result.items.map((order) => {
                const badge = STATUS_BADGE[order.status];
                return (
                  <tr key={order.id} className="hover:bg-[#f7f7f7]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#222222]">
                      {order.orderNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#222222]">{order.guestName}</p>
                      <p className="text-xs text-[#6a6a6a]">{order.guestEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#222222]">
                      {formatMoney(order.totalCents)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6a6a6a]">
                      {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/orders/${order.orderNumber}`}
                        className="text-xs font-semibold text-[#ff385c] hover:text-[#e00b41] hover:underline"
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
