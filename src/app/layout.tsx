import type { Metadata } from 'next';
import Link from 'next/link';
import { AccountBadge } from './(storefront)/_components/account-badge';
import { CartBadge } from './(storefront)/_components/cart-badge';
import { CartProvider } from './(storefront)/_components/cart-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Loja Variável — E-commerce de Produtos Variáveis',
  description: 'Catálogo de produtos variáveis com múltiplas combinações e SKUs.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <CartProvider>
          <header className="border-b border-slate-200 bg-white">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
              <Link href="/" className="text-xl font-bold tracking-tight text-slate-900">
                Loja Variável
              </Link>
              <form action="/" method="GET" className="flex flex-1 max-w-md items-center gap-2">
                <input
                  type="search"
                  name="q"
                  placeholder="Buscar produtos, descrições ou SKU..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Buscar
                </button>
              </form>
              <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
                <Link href="/" className="hover:text-slate-900">
                  Catálogo
                </Link>
                <AccountBadge />
                <CartBadge />
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        </CartProvider>
      </body>
    </html>
  );
}
