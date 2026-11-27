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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ebebeb] pb-5">
        <div>
          <h1 className="text-[28px] font-bold leading-[1.4] text-[#222222]">Minha Conta</h1>
          <p className="text-sm text-[#6a6a6a]">{user.email}</p>
        </div>
        <button type="button" onClick={handleLogout} className="btn-secondary-sm">
          Sair
        </button>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="rounded-lg border border-[#dddddd] bg-[#f7f7f7] px-4 py-3 text-sm text-[#222222]"
        >
          {statusMsg}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
          <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
            Perfil
          </h2>
          <form onSubmit={handleUpdateProfile} className="mt-5 space-y-4">
            <div>
              <label htmlFor="profile-name" className="block text-sm font-medium text-[#6a6a6a]">
                Nome
              </label>
              <input
                id="profile-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="profile-phone" className="block text-sm font-medium text-[#6a6a6a]">
                WhatsApp
              </label>
              <input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-field mt-1.5"
              />
            </div>
            <label className="flex items-center gap-2.5 text-sm text-[#3f3f3f]">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="h-4 w-4 accent-[#ff385c]"
              />
              Receber ofertas e novidades
            </label>
            <button type="submit" className="btn-primary-sm">
              Salvar perfil
            </button>
          </form>
        </section>

        <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
          <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
            Endereços de Entrega
          </h2>

          {addresses.length === 0 ? (
            <p className="text-sm text-[#6a6a6a]">Nenhum endereço cadastrado.</p>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="flex items-start justify-between rounded-lg border border-[#dddddd] p-4 text-sm"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[#222222]">
                      {addr.label}{' '}
                      {addr.isDefault && (
                        <span className="ml-2 rounded-full bg-[#222222] px-2.5 py-0.5 text-[11px] font-semibold text-[#ffffff]">
                          Padrão
                        </span>
                      )}
                    </p>
                    <p className="text-[#3f3f3f]">
                      {addr.street}, {addr.number} — {addr.neighborhood}
                    </p>
                    <p className="text-[#6a6a6a]">
                      {addr.city}/{addr.state} · CEP {addr.postalCode}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 text-xs">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        className="font-medium text-[#222222] hover:underline"
                      >
                        Definir padrão
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="font-medium text-[#c13515] hover:text-[#b32505] hover:underline"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleAddAddress}
            className="space-y-3 border-t border-[#ebebeb] pt-5"
          >
            <h3 className="text-sm font-semibold text-[#222222]">Novo endereço</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                placeholder="Rótulo (Casa)"
                aria-label="Rótulo do endereço"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="input-field-compact"
              />
              <input
                placeholder="Destinatário"
                aria-label="Destinatário"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="input-field-compact"
              />
              <input
                placeholder="CEP (01001000)"
                aria-label="CEP"
                autoComplete="postal-code"
                inputMode="numeric"
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="input-field-compact"
              />
              <input
                placeholder="Número"
                aria-label="Número"
                required
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className="input-field-compact"
              />
            </div>
            <input
              placeholder="Rua / Avenida"
              aria-label="Rua ou Avenida"
              autoComplete="address-line1"
              required
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className="input-field-compact"
            />
            <div className="grid grid-cols-3 gap-2.5">
              <input
                placeholder="Bairro"
                aria-label="Bairro"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="input-field-compact"
              />
              <input
                placeholder="Cidade"
                aria-label="Cidade"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="input-field-compact"
              />
              <input
                placeholder="UF (SP)"
                aria-label="UF"
                required
                maxLength={2}
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="input-field-compact uppercase"
              />
            </div>
            <button type="submit" className="btn-primary-sm">
              Adicionar endereço
            </button>
          </form>
        </section>
      </div>

      <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
        <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.18px] text-[#222222]">
          Meus Pedidos
        </h2>
        {initialOrders.length === 0 ? (
          <p className="text-sm text-[#6a6a6a]">Você ainda não realizou nenhum pedido.</p>
        ) : (
          <div className="divide-y divide-[#ebebeb] text-sm">
            {initialOrders.map((ord) => (
              <div key={ord.id} className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                <div>
                  <Link
                    href={`/orders/${ord.orderNumber}`}
                    className="font-semibold text-[#222222] hover:underline"
                  >
                    {ord.orderNumber}
                  </Link>
                  <p className="text-xs text-[#6a6a6a]">
                    {ord.items.length} item(ns) · {ord.status}
                  </p>
                </div>
                <span className="font-semibold text-[#222222]">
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
