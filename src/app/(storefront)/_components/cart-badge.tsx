'use client';

import Link from 'next/link';
import { useCart } from './cart-provider';

export function CartBadge() {
  const { cart } = useCart();
  const totalItems = cart?.totalItems ?? 0;

  return (
    <Link
      href="/carrinho"
      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
    >
      <span>Carrinho</span>
      <span
        data-testid="cart-badge-count"
        className="inline-flex min-w-5 items-center justify-center rounded-full bg-slate-900 px-1.5 py-0.5 text-xs font-semibold text-white"
      >
        {totalItems}
      </span>
    </Link>
  );
}
