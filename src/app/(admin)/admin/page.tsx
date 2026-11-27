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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Visão Geral</h1>
          <p className="text-sm text-slate-600">
            Resumo operacional de pedidos, faturamento e alertas de estoque.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/products/new"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            + Novo Produto
          </Link>
          <Link
            href="/admin/orders"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Ver Pedidos
          </Link>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Faturamento Confirmado</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {formatMoney(summary.paidRevenueCents)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total de Pedidos</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{totalOrders}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Prontos p/ Separação (Pagos)</p>
          <p className="mt-1 text-2xl font-bold text-blue-700">
            {summary.ordersByStatus.PAID}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Alertas de Estoque (&le; {summary.lowStockThreshold})
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-700">
            {summary.lowStockVariants.length}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Pedidos por Status</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Object.entries(summary.ordersByStatus).map(([status, count]) => (
            <Link
              key={status}
              href={`/admin/orders?status=${status}`}
              className="rounded-lg border border-slate-100 bg-slate-50 p-3 hover:border-slate-300"
            >
              <p className="text-xs text-slate-500">{STATUS_LABELS[status] ?? status}</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{count}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Variantes com Estoque Baixo
          </h2>
          <Link
            href="/admin/products"
            className="text-xs font-medium text-slate-600 hover:underline"
          >
            Gerenciar produtos &rarr;
          </Link>
        </div>

        {summary.lowStockVariants.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            Nenhuma variante ativa com estoque baixo no momento.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Produto</th>
                  <th className="py-2 pr-4">SKU</th>
                  <th className="py-2 pr-4">Disponível</th>
                  <th className="py-2 pr-4">Reservado</th>
                  <th className="py-2 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.lowStockVariants.map((item) => (
                  <tr key={item.variantId}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">
                      {item.productTitle}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">{item.sku}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          item.availableQuantity === 0
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.availableQuantity} un.
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{item.reservedQuantity} un.</td>
                    <td className="py-2.5 text-right">
                      <Link
                        href={`/admin/products/${item.productId}`}
                        className="text-xs font-medium text-blue-700 hover:underline"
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
