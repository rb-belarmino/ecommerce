import Link from 'next/link';
import { ListAdminProductsUseCase } from '@/modules/catalog/application/list-admin-products.use-case';
import type { ProductStatus } from '@/modules/catalog/domain/entities';
import { createCatalogDeps } from '@/modules/catalog/infrastructure/catalog-container';

export const dynamic = 'force-dynamic';

const STATUS_BADGE: Record<ProductStatus, { label: string; className: string }> = {
  ACTIVE: { label: 'Ativo', className: 'bg-[#222222] text-[#ffffff]' },
  DRAFT: { label: 'Rascunho', className: 'bg-[#f7f7f7] text-[#6a6a6a]' },
  ARCHIVED: { label: 'Arquivado', className: 'bg-[#f2f2f2] text-[#929292]' },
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebebeb] pb-4">
        <div>
          <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">
            Produtos &amp; Estoque
          </h1>
          <p className="text-sm text-[#6a6a6a]">
            Gerencie catálogo, variantes, preços e ajustes de estoque.
          </p>
        </div>
        <Link href="/admin/products/new" className="btn-primary-sm">
          + Novo Produto
        </Link>
      </div>

      <search>
        <form className="flex flex-wrap gap-2 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-3">
          <input
            type="text"
            name="search"
            defaultValue={search}
            aria-label="Buscar produtos"
            placeholder="Buscar por título, slug ou SKU..."
            className="input-field-compact min-w-60 flex-1"
          />
          <select
            name="status"
            defaultValue={status ?? ''}
            aria-label="Filtrar por status"
            className="input-field-compact w-auto"
          >
            <option value="">Todos os status</option>
            <option value="ACTIVE">Ativo</option>
            <option value="DRAFT">Rascunho</option>
            <option value="ARCHIVED">Arquivado</option>
          </select>
          <button type="submit" className="btn-secondary-sm">
            Filtrar
          </button>
        </form>
      </search>

      <div
        tabIndex={0}
        role="region"
        aria-label="Lista de produtos"
        className="table-wrapper"
      >
        <table className="text-left text-sm">
          <thead className="text-xs">
            <tr>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Categoria</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Variantes</th>
              <th className="px-4 py-3">Faixa de Preço</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {result.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#6a6a6a]">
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
                  <tr key={product.id} className="hover:bg-[#f7f7f7]">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#222222]">{product.title}</p>
                      <p className="text-xs text-[#6a6a6a]">/{product.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-[#3f3f3f]">{product.category.name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#3f3f3f]">{product.variants.length}</td>
                    <td className="px-4 py-3 text-[#222222]">
                      {minPrice === maxPrice
                        ? formatMoney(minPrice)
                        : `${formatMoney(minPrice)} – ${formatMoney(maxPrice)}`}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="text-xs font-semibold text-[#ff385c] hover:text-[#e00b41] hover:underline"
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
