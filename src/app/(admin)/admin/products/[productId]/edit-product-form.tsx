'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Category, Product, ProductStatus } from '@/modules/catalog/domain/entities';

export function EditProductForm({
  product,
  categories,
  initialStock,
}: {
  product: Product;
  categories: Category[];
  initialStock: Record<string, { available: number; reserved: number }>;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(product.title);
  const [description, setDescription] = useState(product.description);
  const [status, setStatus] = useState<ProductStatus>(product.status);
  const [categoryId, setCategoryId] = useState(product.categoryId);

  const [variants, setVariants] = useState(
    product.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      label: v.attributeValues.map((a) => `${a.attributeName}: ${a.value}`).join(' / ') || 'Padrão',
      priceReais: (v.priceCents / 100).toFixed(2),
      weightGrams: v.weightGrams,
      heightCm: v.heightCm,
      widthCm: v.widthCm,
      lengthCm: v.lengthCm,
      isActive: v.isActive,
    })),
  );

  const [stockMap, setStockMap] = useState(initialStock);
  const [adjustInputs, setAdjustInputs] = useState<
    Record<string, { delta: string; reason: string }>
  >({});
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          status,
          categoryId,
          variants: variants.map((v) => ({
            id: v.id,
            priceCents: Math.round(Number(v.priceReais.replace(',', '.')) * 100),
            weightGrams: Number(v.weightGrams),
            heightCm: Number(v.heightCm),
            widthCm: Number(v.widthCm),
            lengthCm: Number(v.lengthCm),
            isActive: v.isActive,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Erro ao atualizar produto.');
        return;
      }
      setMessage('Produto atualizado com sucesso.');
      router.refresh();
    } catch {
      setError('Falha ao atualizar produto.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAdjustStock(variantId: string) {
    const input = adjustInputs[variantId] ?? { delta: '', reason: '' };
    const delta = Number(input.delta);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/inventory/${variantId}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta, reason: input.reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Não foi possível ajustar o estoque.');
        return;
      }
      setStockMap((prev) => ({
        ...prev,
        [variantId]: {
          available: data.availableQuantity,
          reserved: data.reservedQuantity,
        },
      }));
      setAdjustInputs((prev) => ({ ...prev, [variantId]: { delta: '', reason: '' } }));
      setMessage('Estoque ajustado com sucesso.');
      router.refresh();
    } catch {
      setError('Erro ao ajustar estoque.');
    }
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSaveProduct}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-base font-semibold text-slate-900">Dados Gerais &amp; Variantes</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Título</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProductStatus)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="ACTIVE">Ativo</option>
              <option value="DRAFT">Rascunho</option>
              <option value="ARCHIVED">Arquivado</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Categoria</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Descrição</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-2">SKU</th>
                <th className="py-2 pr-2">Atributos</th>
                <th className="py-2 pr-2">Preço (R$)</th>
                <th className="py-2 pr-2">Ativa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {variants.map((v, idx) => (
                <tr key={v.id}>
                  <td className="py-2 pr-2 font-mono">{v.sku}</td>
                  <td className="py-2 pr-2">{v.label}</td>
                  <td className="py-2 pr-2">
                    <input
                      value={v.priceReais}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, priceReais: e.target.value } : row,
                          ),
                        )
                      }
                      className="w-24 rounded border border-slate-300 px-2 py-1"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      type="checkbox"
                      checked={v.isActive}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, isActive: e.target.checked } : row,
                          ),
                        )
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Ajuste Manual de Estoque</h2>
        <div className="space-y-3">
          {variants.map((v) => {
            const stock = stockMap[v.id] ?? { available: 0, reserved: 0 };
            const adj = adjustInputs[v.id] ?? { delta: '', reason: '' };
            return (
              <div
                key={v.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-slate-900">{v.sku}</p>
                  <p className="text-xs text-slate-600">
                    Disponível: <strong>{stock.available}</strong> | Reservado:{' '}
                    <strong>{stock.reserved}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    placeholder="+10 ou -2"
                    value={adj.delta}
                    onChange={(e) =>
                      setAdjustInputs((prev) => ({
                        ...prev,
                        [v.id]: { ...adj, delta: e.target.value },
                      }))
                    }
                    className="w-28 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Motivo do ajuste"
                    value={adj.reason}
                    onChange={(e) =>
                      setAdjustInputs((prev) => ({
                        ...prev,
                        [v.id]: { ...adj, reason: e.target.value },
                      }))
                    }
                    className="w-56 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAdjustStock(v.id)}
                    className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-600"
                  >
                    Aplicar Ajuste
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
