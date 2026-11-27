'use client';

import Link from 'next/link';
import { useCart } from './cart-provider';

export function CartBadge() {
  const { cart } = useCart();
  const totalItems = cart?.totalItems ?? 0;

  return (
    <Link
      href="/cart"
      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#dddddd] bg-[#ffffff] px-3.5 py-1.5 text-sm font-medium text-[#222222] transition hover:bg-[#f7f7f7]"
    >
      <span>Carrinho</span>
      <span
        data-testid="cart-badge-count"
        className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#ff385c] px-1.5 py-0.5 text-xs font-semibold text-[#ffffff]"
      >
        {totalItems}
      </span>
    </Link>
  );
}
