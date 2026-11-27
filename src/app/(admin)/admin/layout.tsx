import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { getSessionUser } from '@/modules/admin/infrastructure/admin-auth';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getSessionUser();

  if (!session) {
    redirect('/login?redirect=/admin');
  }

  if (session.role !== 'ADMIN') {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-6 text-center">
        <span className="rounded-full border border-[#c13515]/30 bg-[#fff5f5] px-3.5 py-1 text-xs font-semibold text-[#c13515]">
          403 — Acesso Negado
        </span>
        <h1 className="mt-4 text-[22px] font-medium tracking-[-0.44px] text-[#222222]">
          Área restrita a administradores
        </h1>
        <p className="mt-2 text-sm text-[#6a6a6a]">
          Sua conta atual não possui permissão de administrador para acessar o painel de gestão.
        </p>
        <Link href="/" className="btn-primary mt-6">
          Voltar para a loja
        </Link>
      </main>
    );
  }

  return (
    <div className="bg-[#ffffff] text-[#222222]">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 md:flex-row">
        <aside className="w-full shrink-0 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5 md:w-60 md:self-start">
          <div className="mb-4 border-b border-[#ebebeb] pb-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.32px] text-[#6a6a6a]">
              Backoffice
            </p>
            <h2 className="mt-0.5 text-lg font-semibold text-[#222222]">Painel Admin</h2>
          </div>
          <nav aria-label="Navegação administrativa" className="flex flex-col gap-1 text-sm font-medium">
            <Link
              href="/admin"
              className="rounded-lg px-3 py-2 text-[#222222] transition hover:bg-[#f7f7f7]"
            >
              Visão Geral
            </Link>
            <Link
              href="/admin/products"
              className="rounded-lg px-3 py-2 text-[#222222] transition hover:bg-[#f7f7f7]"
            >
              Produtos &amp; Estoque
            </Link>
            <Link
              href="/admin/orders"
              className="rounded-lg px-3 py-2 text-[#222222] transition hover:bg-[#f7f7f7]"
            >
              Pedidos
            </Link>
            <Link
              href="/admin/coupons"
              className="rounded-lg px-3 py-2 text-[#222222] transition hover:bg-[#f7f7f7]"
            >
              Cupons
            </Link>
            <Link
              href="/admin/reviews"
              className="rounded-lg px-3 py-2 text-[#222222] transition hover:bg-[#f7f7f7]"
            >
              Avaliações
            </Link>
            <Link
              href="/healthcheck"
              className="rounded-lg px-3 py-2 text-[#222222] transition hover:bg-[#f7f7f7]"
            >
              Healthcheck
            </Link>
          </nav>
          <div className="mt-6 border-t border-[#ebebeb] pt-3">
            <Link
              href="/"
              className="block rounded-lg px-3 py-2 text-xs font-medium text-[#6a6a6a] transition hover:bg-[#f7f7f7] hover:text-[#222222]"
            >
              ← Ir para a loja
            </Link>
          </div>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
