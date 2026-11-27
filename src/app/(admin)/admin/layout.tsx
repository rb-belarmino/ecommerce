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
      <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
        <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
          403 — Acesso Negado
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          Área restrita a administradores
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Sua conta atual não possui permissão de administrador para acessar o painel de gestão.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Voltar para a loja
        </Link>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:flex-row">
        <aside className="w-full shrink-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:w-60 md:self-start">
          <div className="mb-4 border-b border-slate-100 pb-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Backoffice
            </p>
            <h2 className="text-lg font-bold text-slate-900">Painel Admin</h2>
          </div>
          <nav className="flex flex-col gap-1 text-sm font-medium">
            <Link
              href="/admin"
              className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              Visão Geral
            </Link>
            <Link
              href="/admin/products"
              className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              Produtos &amp; Estoque
            </Link>
            <Link
              href="/admin/orders"
              className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              Pedidos
            </Link>
            <Link
              href="/admin/coupons"
              className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              Cupons
            </Link>
            <Link
              href="/admin/reviews"
              className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              Avaliações
            </Link>
          </nav>
          <div className="mt-6 border-t border-slate-100 pt-3">
            <Link
              href="/"
              className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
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
