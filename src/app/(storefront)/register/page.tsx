'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCart } from '../_components/cart-provider';

export default function RegisterPage() {
  const router = useRouter();
  const { refreshCart } = useCart();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone: phone.trim() || null,
          password,
          marketingOptIn,
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? 'Erro ao criar conta.');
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
      <h1 className="text-[22px] font-medium tracking-[-0.44px] text-[#222222]">Criar Conta</h1>
      <p className="mt-1.5 text-sm text-[#6a6a6a]">
        Cadastre-se para salvar endereços e acompanhar seus pedidos.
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
          <label htmlFor="name" className="block text-sm font-medium text-[#6a6a6a]">
            Nome completo
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>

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
          <label htmlFor="phone" className="block text-sm font-medium text-[#6a6a6a]">
            WhatsApp (opcional)
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="11999999999"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-[#6a6a6a]">
            Senha (mínimo 8 caracteres)
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>

        <label className="flex items-start gap-2.5 text-sm text-[#3f3f3f]">
          <input
            type="checkbox"
            checked={marketingOptIn}
            onChange={(e) => setMarketingOptIn(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[#ff385c]"
          />
          <span>Desejo receber novidades e ofertas por e-mail e WhatsApp.</span>
        </label>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Criando conta...' : 'Cadastrar'}
        </button>
      </form>

      <p className="mt-6 border-t border-[#ebebeb] pt-4 text-center text-sm text-[#6a6a6a]">
        Já tem conta?{' '}
        <Link href="/login" className="font-semibold text-[#ff385c] hover:text-[#e00b41] hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
