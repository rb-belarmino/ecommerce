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
      <Link href="/account" className="text-sm font-medium text-slate-700 hover:text-slate-900">
        Olá, {userName.split(' ')[0]}
      </Link>
    );
  }

  return (
    <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900">
      Entrar
    </Link>
  );
}
