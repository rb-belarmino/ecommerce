'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export function AccountBadge() {
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { data?: { name?: string } | null } | null) => {
        setUserName(json?.data?.name ?? null);
      })
      .catch(() => {});
  }, []);

  if (userName) {
    return (
      <Link
        href="/account"
        className="inline-flex min-h-10 items-center rounded-full border border-[#dddddd] bg-[#ffffff] px-3.5 py-1.5 text-sm font-medium text-[#222222] transition hover:bg-[#f7f7f7]"
      >
        Olá, {userName.split(' ')[0]}
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className="inline-flex min-h-10 items-center rounded-full px-3.5 py-1.5 text-sm font-medium text-[#222222] transition hover:bg-[#f7f7f7]"
    >
      Entrar
    </Link>
  );
}
