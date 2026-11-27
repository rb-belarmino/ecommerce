'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Coupon, CouponType } from '@/modules/coupons/domain/entities';

function formatDiscount(coupon: Coupon): string {
  if (coupon.type === 'PERCENTAGE') {
    return `${coupon.value}%`;
  }
  return (coupon.value / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function CouponsManager({ initialCoupons }: { initialCoupons: Coupon[] }) {
  const router = useRouter();
  const [coupons, setCoupons] = useState(initialCoupons);
  const [code, setCode] = useState('');
  const [type, setType] = useState<CouponType>('PERCENTAGE');
  const [valueInput, setValueInput] = useState('10');
  const [minOrderReais, setMinOrderReais] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const value =
        type === 'PERCENTAGE'
          ? Math.round(Number(valueInput))
          : Math.round(Number(valueInput.replace(',', '.')) * 100);

      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          type,
          value,
          minOrderCents: minOrderReais
            ? Math.round(Number(minOrderReais.replace(',', '.')) * 100)
            : null,
          maxUses: maxUses ? Number(maxUses) : null,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Erro ao criar cupom.');
        return;
      }
      setCoupons((prev) => [data, ...prev]);
      setCode('');
      setMinOrderReais('');
      setMaxUses('');
      router.refresh();
    } catch {
      setError('Falha ao salvar cupom.');
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleActive(coupon: Coupon) {
    setError(null);
    const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !coupon.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? 'Erro ao atualizar cupom.');
      return;
    }
    setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? data : c)));
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-6"
      >
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700">Código</label>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="EX: BEMVINDO10"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Tipo</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CouponType)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="PERCENTAGE">Percentual (%)</option>
            <option value="FIXED">Valor Fixo (R$)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            {type === 'PERCENTAGE' ? 'Desconto (%)' : 'Desconto (R$)'}
          </label>
          <input
            required
            value={valueInput}
            onChange={(e) => setValueInput(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Pedido mín. (R$)</label>
          <input
            value={minOrderReais}
            onChange={(e) => setMinOrderReais(e.target.value)}
            placeholder="Opcional"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Limite de usos</label>
          <input
            type="number"
            min={1}
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
            placeholder="Ilimitado"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="md:col-span-6 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? 'Criando...' : '+ Criar Cupom'}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Desconto</th>
              <th className="px-4 py-3">Usos</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {coupons.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Nenhum cupom cadastrado.
                </td>
              </tr>
            ) : (
              coupons.map((coupon) => (
                <tr key={coupon.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                    {coupon.code}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{formatDiscount(coupon)}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {coupon.usedCount}
                    {coupon.maxUses ? ` / ${coupon.maxUses}` : ''}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        coupon.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {coupon.isActive ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleActive(coupon)}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      {coupon.isActive ? 'Desativar' : 'Ativar'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
