'use client';

import Link from 'next/link';
import { useState } from 'react';

export default function PasswordResetPage() {
  const [step, setStep] = useState<'request' | 'confirm'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const res = await fetch('/api/auth/password-reset/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (res.ok) {
      setMessage('Se o e-mail existir, enviamos as instruções (veja o console em dev).');
      setStep('confirm');
    } else {
      setError('Não foi possível solicitar a recuperação.');
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const res = await fetch('/api/auth/password-reset/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
    const json = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(json.error?.message ?? 'Token inválido ou expirado.');
      return;
    }
    setMessage('Senha redefinida com sucesso! Você já pode fazer login.');
  }

  return (
    <div className="shadow-float mx-auto max-w-md rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-8">
      <h1 className="text-[22px] font-medium tracking-[-0.44px] text-[#222222]">
        Recuperar Senha
      </h1>

      {message && (
        <div className="mt-4 rounded-lg border border-[#dddddd] bg-[#f7f7f7] px-3 py-2 text-sm text-[#222222]">
          {message}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-3 py-2 text-sm text-[#c13515]"
        >
          {error}
        </div>
      )}

      {step === 'request' ? (
        <form onSubmit={handleRequest} className="mt-5 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[#6a6a6a]">
              E-mail cadastrado
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field mt-1.5"
            />
          </div>
          <button type="submit" className="btn-primary w-full">
            Solicitar token
          </button>
        </form>
      ) : (
        <form onSubmit={handleConfirm} className="mt-5 space-y-4">
          <div>
            <label htmlFor="token" className="block text-sm font-medium text-[#6a6a6a]">
              Token recebido
            </label>
            <input
              id="token"
              name="token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="input-field mt-1.5 font-mono"
            />
          </div>
          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-[#6a6a6a]">
              Nova senha (mínimo 8 caracteres)
            </label>
            <input
              id="newPassword"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-field mt-1.5"
            />
          </div>
          <button type="submit" className="btn-primary w-full">
            Redefinir senha
          </button>
        </form>
      )}

      <p className="mt-6 border-t border-[#ebebeb] pt-4 text-center text-sm text-[#6a6a6a]">
        <Link href="/login" className="hover:text-[#222222] hover:underline">
          Voltar para login
        </Link>
      </p>
    </div>
  );
}
