import Link from 'next/link';
import { getAdminDashboardUseCase } from '@/modules/admin/infrastructure/admin-container';

export const dynamic = 'force-dynamic';

function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: 'Aguardando Pagamento',
  PAID: 'Pagos',
  PROCESSING: 'Em Preparação',
  SHIPPED: 'Enviados',
  DELIVERED: 'Entregues',
  CANCELLED: 'Cancelados',
};

export default async function AdminDashboardPage() {
  const summary = await getAdminDashboardUseCase().execute();
  const totalOrders = Object.values(summary.ordersByStatus).reduce((acc, n) => acc + n, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebebeb] pb-4">
        <div>
          <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">Visão Geral</h1>
          <p className="text-sm text-[#6a6a6a]">
            Resumo operacional de pedidos, faturamento e alertas de estoque.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/products/new" className="btn-primary-sm">
            + Novo Produto
          </Link>
          <Link href="/admin/orders" className="btn-secondary-sm">
            Ver Pedidos
          </Link>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
          <p className="text-xs font-medium text-[#6a6a6a]">Faturamento Confirmado</p>
          <p className="mt-1.5 text-2xl font-bold text-[#222222]">
            {formatMoney(summary.paidRevenueCents)}
          </p>
        </div>
        <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
          <p className="text-xs font-medium text-[#6a6a6a]">Total de Pedidos</p>
          <p className="mt-1.5 text-2xl font-bold text-[#222222]">{totalOrders}</p>
        </div>
        <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
          <p className="text-xs font-medium text-[#6a6a6a]">Prontos p/ Separação (Pagos)</p>
          <p className="mt-1.5 text-2xl font-bold text-[#ff385c]">{summary.ordersByStatus.PAID}</p>
        </div>
        <div className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
          <p className="text-xs font-medium text-[#6a6a6a]">
            Alertas de Estoque (&le; {summary.lowStockThreshold})
          </p>
          <p className="mt-1.5 text-2xl font-bold text-[#c13515]">
            {summary.lowStockVariants.length}
          </p>
        </div>
      </section>

      <section className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
        <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
          Pedidos por Status
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Object.entries(summary.ordersByStatus).map(([status, count]) => (
            <Link
              key={status}
              href={`/admin/orders?status=${status}`}
              className="rounded-lg border border-[#ebebeb] bg-[#f7f7f7] p-3.5 transition hover:border-[#222222]"
            >
              <p className="text-xs text-[#6a6a6a]">{STATUS_LABELS[status] ?? status}</p>
              <p className="mt-1 text-xl font-bold text-[#222222]">{count}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
            Variantes com Estoque Baixo
          </h2>
          <Link
            href="/admin/products"
            className="text-xs font-semibold text-[#ff385c] hover:text-[#e00b41] hover:underline"
          >
            Gerenciar produtos &rarr;
          </Link>
        </div>

        {summary.lowStockVariants.length === 0 ? (
          <p className="text-sm text-[#6a6a6a]">
            Nenhuma variante ativa com estoque baixo no momento.
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Variantes com estoque baixo"
            className="table-wrapper"
          >
            <table className="text-left text-sm">
              <thead className="text-xs">
                <tr>
                  <th className="px-4 py-3">Produto</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Disponível</th>
                  <th className="px-4 py-3">Reservado</th>
                  <th className="px-4 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody>
                {summary.lowStockVariants.map((item) => (
                  <tr key={item.variantId} className="hover:bg-[#f7f7f7]">
                    <td className="px-4 py-3 font-medium text-[#222222]">{item.productTitle}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#6a6a6a]">{item.sku}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.availableQuantity === 0
                            ? 'bg-[#fff5f5] text-[#c13515]'
                            : 'bg-[#f7f7f7] text-[#222222]'
                        }`}
                      >
                        {item.availableQuantity} un.
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#6a6a6a]">{item.reservedQuantity} un.</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/products/${item.productId}`}
                        className="text-xs font-semibold text-[#ff385c] hover:text-[#e00b41] hover:underline"
                      >
                        Ajustar estoque
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
