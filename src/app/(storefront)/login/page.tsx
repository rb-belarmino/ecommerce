'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCart } from '../_components/cart-provider';

export default function LoginPage() {
  const router = useRouter();
  const { refreshCart } = useCart();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? 'Erro ao entrar.');
        return;
      }
      await refreshCart();
      router.push('/account');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="shadow-float mx-auto max-w-md rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-8">
      <h1 className="text-[22px] font-medium tracking-[-0.44px] text-[#222222]">Entrar</h1>
      <p className="mt-1.5 text-sm text-[#6a6a6a]">
        Acesse sua conta para gerenciar endereços e pedidos.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-3 py-2 text-sm text-[#c13515]"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-[#6a6a6a]">
            E-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-[#6a6a6a]">
            Senha
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      <div className="mt-6 flex items-center justify-between border-t border-[#ebebeb] pt-4 text-sm text-[#6a6a6a]">
        <Link href="/forgot-password" className="hover:text-[#222222] hover:underline">
          Esqueci minha senha
        </Link>
        <Link href="/register" className="font-semibold text-[#ff385c] hover:text-[#e00b41] hover:underline">
          Criar conta
        </Link>
      </div>
    </div>
  );
}
