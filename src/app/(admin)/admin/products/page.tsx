import Link from 'next/link';
import { ListAdminProductsUseCase } from '@/modules/catalog/application/list-admin-products.use-case';
import type { ProductStatus } from '@/modules/catalog/domain/entities';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';

export const dynamic = 'force-dynamic';

const STATUS_BADGE: Record<ProductStatus, { label: string; className: string }> = {
  ACTIVE: { label: 'Ativo', className: 'bg-emerald-100 text-emerald-700' },
  DRAFT: { label: 'Rascunho', className: 'bg-amber-100 text-amber-800' },
  ARCHIVED: { label: 'Arquivado', className: 'bg-slate-200 text-slate-700' },
};

function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const search = sp.search ?? '';
  const status =
    sp.status === 'ACTIVE' || sp.status === 'DRAFT' || sp.status === 'ARCHIVED'
      ? (sp.status as ProductStatus)
      : undefined;

  const { repository } = createCatalogDeps();
  const result = await new ListAdminProductsUseCase(repository).execute({
    search: search || undefined,
    status,
    page: 1,
    pageSize: 50,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Produtos &amp; Estoque</h1>
          <p className="text-sm text-slate-600">
            Gerencie catálogo, variantes, preços e ajustes de estoque.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          + Novo Produto
        </Link>
      </div>

      <form className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <input
          type="text"
          name="search"
          defaultValue={search}
          placeholder="Buscar por título, slug ou SKU..."
          className="min-w-60 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
        <select
          name="status"
          defaultValue={status ?? ''}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        >
          <option value="">Todos os status</option>
          <option value="ACTIVE">Ativo</option>
          <option value="DRAFT">Rascunho</option>
          <option value="ARCHIVED">Arquivado</option>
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
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Categoria</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Variantes</th>
              <th className="px-4 py-3">Faixa de Preço</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {result.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Nenhum produto encontrado.
                </td>
              </tr>
            ) : (
              result.items.map((product) => {
                const badge = STATUS_BADGE[product.status];
                const prices = product.variants.map((v) => v.promoPriceCents ?? v.priceCents);
                const minPrice = prices.length ? Math.min(...prices) : 0;
                const maxPrice = prices.length ? Math.max(...prices) : 0;
                return (
                  <tr key={product.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{product.title}</p>
                      <p className="text-xs text-slate-500">/{product.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{product.category.name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{product.variants.length}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {minPrice === maxPrice
                        ? formatMoney(minPrice)
                        : `${formatMoney(minPrice)} – ${formatMoney(maxPrice)}`}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Editar / Estoque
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
