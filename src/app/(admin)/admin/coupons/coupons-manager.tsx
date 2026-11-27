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
        <div
          role="alert"
          className="rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-4 py-3 text-sm text-[#c13515]"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="grid gap-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6 md:grid-cols-6"
      >
        <div className="md:col-span-2">
          <label htmlFor="coupon-code" className="block text-xs font-semibold text-[#6a6a6a]">
            Código
          </label>
          <input
            id="coupon-code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="EX: BEMVINDO10"
            className="input-field-compact mt-1.5 font-mono uppercase"
          />
        </div>
        <div>
          <label htmlFor="coupon-type" className="block text-xs font-semibold text-[#6a6a6a]">
            Tipo
          </label>
          <select
            id="coupon-type"
            value={type}
            onChange={(e) => setType(e.target.value as CouponType)}
            className="input-field-compact mt-1.5"
          >
            <option value="PERCENTAGE">Percentual (%)</option>
            <option value="FIXED">Valor Fixo (R$)</option>
          </select>
        </div>
        <div>
          <label htmlFor="coupon-value" className="block text-xs font-semibold text-[#6a6a6a]">
            {type === 'PERCENTAGE' ? 'Desconto (%)' : 'Desconto (R$)'}
          </label>
          <input
            id="coupon-value"
            required
            value={valueInput}
            onChange={(e) => setValueInput(e.target.value)}
            className="input-field-compact mt-1.5"
          />
        </div>
        <div>
          <label htmlFor="coupon-min" className="block text-xs font-semibold text-[#6a6a6a]">
            Pedido mín. (R$)
          </label>
          <input
            id="coupon-min"
            value={minOrderReais}
            onChange={(e) => setMinOrderReais(e.target.value)}
            placeholder="Opcional"
            className="input-field-compact mt-1.5"
          />
        </div>
        <div>
          <label htmlFor="coupon-max" className="block text-xs font-semibold text-[#6a6a6a]">
            Limite de usos
          </label>
          <input
            id="coupon-max"
            type="number"
            min={1}
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
            placeholder="Ilimitado"
            className="input-field-compact mt-1.5"
          />
        </div>
        <div className="flex justify-end md:col-span-6">
          <button type="submit" disabled={submitting} className="btn-primary-sm">
            {submitting ? 'Criando...' : '+ Criar Cupom'}
          </button>
        </div>
      </form>

      <div
        tabIndex={0}
        role="region"
        aria-label="Lista de cupons"
        className="table-wrapper"
      >
        <table className="text-left text-sm">
          <thead className="text-xs">
            <tr>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Desconto</th>
              <th className="px-4 py-3">Usos</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ação</th>
            </tr>
          </thead>
          <tbody>
            {coupons.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#6a6a6a]">
                  Nenhum cupom cadastrado.
                </td>
              </tr>
            ) : (
              coupons.map((coupon) => (
                <tr key={coupon.id} className="hover:bg-[#f7f7f7]">
                  <td className="px-4 py-3 font-mono font-semibold text-[#222222]">
                    {coupon.code}
                  </td>
                  <td className="px-4 py-3 text-[#3f3f3f]">{formatDiscount(coupon)}</td>
                  <td className="px-4 py-3 text-[#6a6a6a]">
                    {coupon.usedCount}
                    {coupon.maxUses ? ` / ${coupon.maxUses}` : ''}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        coupon.isActive
                          ? 'bg-[#222222] text-[#ffffff]'
                          : 'bg-[#f2f2f2] text-[#6a6a6a]'
                      }`}
                    >
                      {coupon.isActive ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleActive(coupon)}
                      className="text-xs font-semibold text-[#ff385c] hover:text-[#e00b41] hover:underline"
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
