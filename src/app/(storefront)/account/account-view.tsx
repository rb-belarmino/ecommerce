'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { CustomerAddress, CustomerUser } from '@/modules/customers/domain/entities';
import type { Order } from '@/modules/orders/domain/entities';
import { formatBrlFromCents } from '@/shared/utils/money';
import { useCart } from '../_components/cart-provider';

export function AccountView({
  initialUser,
  initialAddresses,
  initialOrders,
}: {
  initialUser: CustomerUser;
  initialAddresses: CustomerAddress[];
  initialOrders: Order[];
}) {
  const router = useRouter();
  const { refreshCart } = useCart();
  const [user, setUser] = useState(initialUser);
  const [addresses, setAddresses] = useState(initialAddresses);
  const [name, setName] = useState(initialUser.name);
  const [phone, setPhone] = useState(initialUser.phone ?? '');
  const [marketingOptIn, setMarketingOptIn] = useState(initialUser.marketingOptIn);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [label, setLabel] = useState('Casa');
  const [recipientName, setRecipientName] = useState(initialUser.name);
  const [postalCode, setPostalCode] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone: phone.trim() || null, marketingOptIn }),
    });
    const json = (await res.json()) as { data?: CustomerUser };
    if (res.ok && json.data) {
      setUser(json.data);
      setStatusMsg('Perfil atualizado!');
    }
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/account/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label,
        recipientName,
        postalCode,
        street,
        number,
        neighborhood,
        city,
        state,
        isDefault: addresses.length === 0,
      }),
    });
    const json = (await res.json()) as { data?: CustomerAddress };
    if (res.ok && json.data) {
      setAddresses((prev) => [...prev, json.data!]);
      setPostalCode('');
      setStreet('');
      setNumber('');
      setNeighborhood('');
      setCity('');
      setState('');
      setStatusMsg('Endereço adicionado!');
    }
  }

  async function handleSetDefault(id: string) {
    const res = await fetch(`/api/account/addresses/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isDefault: true }),
    });
    if (res.ok) {
      setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === id })));
    }
  }

  async function handleDeleteAddress(id: string) {
    const res = await fetch(`/api/account/addresses/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    await refreshCart();
    router.push('/');
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Minha Conta</h1>
          <p className="text-sm text-slate-500">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Sair
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Perfil</h2>
          <form onSubmit={handleUpdateProfile} className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Nome</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">WhatsApp</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
              />
              Receber ofertas e novidades
            </label>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Salvar perfil
            </button>
          </form>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Endereços de Entrega</h2>

          {addresses.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum endereço cadastrado.</p>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="flex items-start justify-between rounded-lg border border-slate-200 p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {addr.label}{' '}
                      {addr.isDefault && (
                        <span className="ml-2 rounded-full bg-slate-900 px-2 py-0.5 text-xs text-white">
                          Padrão
                        </span>
                      )}
                    </p>
                    <p className="text-slate-600">
                      {addr.street}, {addr.number} — {addr.neighborhood}
                    </p>
                    <p className="text-slate-500">
                      {addr.city}/{addr.state} · CEP {addr.postalCode}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 text-xs">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        className="font-medium text-slate-700 hover:underline"
                      >
                        Definir padrão
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-rose-600 hover:underline"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddAddress} className="space-y-3 border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold text-slate-800">Novo endereço</h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Rótulo (Casa)"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Destinatário"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="CEP (01001000)"
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Número"
                required
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <input
              placeholder="Rua / Avenida"
              required
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                placeholder="Bairro"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Cidade"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="UF (SP)"
                required
                maxLength={2}
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Adicionar endereço
            </button>
          </form>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Meus Pedidos</h2>
        {initialOrders.length === 0 ? (
          <p className="text-sm text-slate-500">Você ainda não realizou nenhum pedido.</p>
        ) : (
          <div className="divide-y divide-slate-200 text-sm">
            {initialOrders.map((ord) => (
              <div key={ord.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <Link
                    href={`/orders/${ord.orderNumber}`}
                    className="font-semibold text-slate-900 hover:underline"
                  >
                    {ord.orderNumber}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {ord.items.length} item(ns) · {ord.status}
                  </p>
                </div>
                <span className="font-bold text-slate-900">
                  {formatBrlFromCents(ord.totalCents)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
