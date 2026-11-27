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
      <body className="flex min-h-screen flex-col bg-[#ffffff] text-[#222222] antialiased">
        <CartProvider>
          <header className="sticky top-0 z-30 border-b border-[#dddddd] bg-[#ffffff]">
            <div className="mx-auto flex min-h-20 max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
              <Link
                href="/"
                className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#ff385c]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-7 w-7 fill-[#ff385c]"
                >
                  <path d="M12 2C9.2 2 6.8 4.4 5.2 7.8 3.6 11.2 2.5 14.9 3.6 17.8 4.6 20.4 7.1 22 9.8 22c1.2 0 1.8-.5 2.2-1.1.4.6 1 1.1 2.2 1.1 2.7 0 5.2-1.6 6.2-4.2 1.1-2.9 0-6.6-1.6-10C17.2 4.4 14.8 2 12 2Zm0 15.8c-.7 0-1.3-.6-1.3-1.4 0-.9.6-2.1 1.3-3 .7.9 1.3 2.1 1.3 3 0 .8-.6 1.4-1.3 1.4Z" />
                </svg>
                <span>Loja Variável</span>
              </Link>

              <search className="order-3 w-full md:order-2 md:w-auto md:flex-1 md:max-w-[480px]">
                <form
                  action="/"
                  method="GET"
                  className="shadow-float flex h-12 items-center rounded-full border border-[#dddddd] bg-[#ffffff] pl-5 pr-1.5 transition hover:border-[#c1c1c1]"
                >
                  <label htmlFor="global-search" className="sr-only">
                    Buscar produtos, descrições ou SKU
                  </label>
                  <input
                    id="global-search"
                    type="search"
                    name="q"
                    placeholder="Buscar produtos, descrições ou SKU..."
                    className="w-full bg-transparent text-sm font-medium text-[#222222] placeholder:font-normal placeholder:text-[#6a6a6a] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Buscar"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff385c] text-[#ffffff] transition hover:bg-[#e00b41]"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      className="h-4 w-4"
                    >
                      <circle cx="11" cy="11" r="7" />
                      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                    </svg>
                  </button>
                </form>
              </search>

              <nav
                aria-label="Navegação principal"
                className="order-2 flex items-center gap-3 sm:gap-5 md:order-3"
              >
                <Link
                  href="/"
                  className="hidden rounded-full px-3 py-2 text-sm font-semibold text-[#222222] transition hover:bg-[#f7f7f7] sm:inline-flex"
                >
                  Catálogo
                </Link>
                <AccountBadge />
                <CartBadge />
              </nav>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
            {children}
          </main>

          <footer className="border-t border-[#ebebeb] bg-[#ffffff]">
            <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-10">
              <div className="grid gap-6 sm:grid-cols-3">
                <div>
                  <h2 className="text-base font-medium text-[#222222]">Atendimento</h2>
                  <ul className="mt-3 space-y-2.5 text-sm text-[#3f3f3f]">
                    <li>
                      <Link href="/orders" className="hover:underline">
                        Acompanhar pedidos
                      </Link>
                    </li>
                    <li>
                      <Link href="/cart" className="hover:underline">
                        Carrinho e frete
                      </Link>
                    </li>
                    <li>
                      <Link href="/account" className="hover:underline">
                        Minha conta e endereços
                      </Link>
                    </li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-base font-medium text-[#222222]">Loja</h2>
                  <ul className="mt-3 space-y-2.5 text-sm text-[#3f3f3f]">
                    <li>
                      <Link href="/" className="hover:underline">
                        Explorar catálogo
                      </Link>
                    </li>
                    <li>
                      <Link href="/login" className="hover:underline">
                        Entrar
                      </Link>
                    </li>
                    <li>
                      <Link href="/register" className="hover:underline">
                        Criar conta
                      </Link>
                    </li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-base font-medium text-[#222222]">Operação &amp; Sistema</h2>
                  <ul className="mt-3 space-y-2.5 text-sm text-[#3f3f3f]">
                    <li>
                      <Link href="/admin" className="hover:underline">
                        Painel Administrativo
                      </Link>
                    </li>
                    <li>
                      <Link href="/healthcheck" className="hover:underline">
                        Status do Sistema (Healthcheck)
                      </Link>
                    </li>
                    <li>
                      <Link href="/api/health" className="hover:underline">
                        Endpoint JSON (/api/health)
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#dddddd] pt-6 text-[13px] text-[#6a6a6a]">
                <p>© {new Date().getFullYear()} Loja Variável · Todos os direitos reservados</p>
                <div className="flex items-center gap-4 font-medium text-[#222222]">
                  <span>Português (BR)</span>
                  <span>R$ BRL</span>
                </div>
              </div>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
