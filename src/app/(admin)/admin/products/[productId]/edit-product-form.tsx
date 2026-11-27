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
        <div
          role="status"
          className="rounded-lg border border-[#dddddd] bg-[#f7f7f7] px-4 py-3 text-sm text-[#222222]"
        >
          {message}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-4 py-3 text-sm text-[#c13515]"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleSaveProduct}
        className="space-y-5 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6"
      >
        <h2 className="text-base font-semibold text-[#222222]">Dados Gerais &amp; Variantes</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="edit-title" className="block text-xs font-semibold text-[#6a6a6a]">
              Título
            </label>
            <input
              id="edit-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field-compact mt-1.5"
            />
          </div>
          <div>
            <label htmlFor="edit-status" className="block text-xs font-semibold text-[#6a6a6a]">
              Status
            </label>
            <select
              id="edit-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProductStatus)}
              className="input-field-compact mt-1.5"
            >
              <option value="ACTIVE">Ativo</option>
              <option value="DRAFT">Rascunho</option>
              <option value="ARCHIVED">Arquivado</option>
            </select>
          </div>
          <div>
            <label htmlFor="edit-cat" className="block text-xs font-semibold text-[#6a6a6a]">
              Categoria
            </label>
            <select
              id="edit-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="input-field-compact mt-1.5"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="edit-desc" className="block text-xs font-semibold text-[#6a6a6a]">
              Descrição
            </label>
            <textarea
              id="edit-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field mt-1.5 min-h-24"
            />
          </div>
        </div>

        <div tabIndex={0} role="region" aria-label="Tabela de variantes" className="table-wrapper">
          <table className="text-left text-xs">
            <thead>
              <tr>
                <th className="px-3 py-2.5">SKU</th>
                <th className="px-3 py-2.5">Atributos</th>
                <th className="px-3 py-2.5">Preço (R$)</th>
                <th className="px-3 py-2.5">Ativa</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v, idx) => (
                <tr key={v.id}>
                  <td className="px-3 py-2.5 font-mono text-[#222222]">{v.sku}</td>
                  <td className="px-3 py-2.5 text-[#3f3f3f]">{v.label}</td>
                  <td className="px-3 py-2.5">
                    <input
                      aria-label={`Preço de ${v.sku}`}
                      value={v.priceReais}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, priceReais: e.target.value } : row,
                          ),
                        )
                      }
                      className="input-field-compact w-24 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label={`Ativar ${v.sku}`}
                      checked={v.isActive}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, isActive: e.target.checked } : row,
                          ),
                        )
                      }
                      className="h-4 w-4 accent-[#ff385c]"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary-sm">
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>

      <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
        <h2 className="text-base font-semibold text-[#222222]">Ajuste Manual de Estoque</h2>
        <div className="space-y-3">
          {variants.map((v) => {
            const stock = stockMap[v.id] ?? { available: 0, reserved: 0 };
            const adj = adjustInputs[v.id] ?? { delta: '', reason: '' };
            return (
              <div
                key={v.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#ebebeb] bg-[#f7f7f7] p-3.5 text-sm"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-[#222222]">{v.sku}</p>
                  <p className="text-xs text-[#6a6a6a]">
                    Disponível: <strong className="text-[#222222]">{stock.available}</strong> |{' '}
                    Reservado: <strong className="text-[#222222]">{stock.reserved}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    aria-label={`Delta de estoque para ${v.sku}`}
                    placeholder="+10 ou -2"
                    value={adj.delta}
                    onChange={(e) =>
                      setAdjustInputs((prev) => ({
                        ...prev,
                        [v.id]: { ...adj, delta: e.target.value },
                      }))
                    }
                    className="input-field-compact w-28 text-xs"
                  />
                  <input
                    type="text"
                    aria-label={`Motivo do ajuste para ${v.sku}`}
                    placeholder="Motivo do ajuste"
                    value={adj.reason}
                    onChange={(e) =>
                      setAdjustInputs((prev) => ({
                        ...prev,
                        [v.id]: { ...adj, reason: e.target.value },
                      }))
                    }
                    className="input-field-compact w-56 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAdjustStock(v.id)}
                    className="btn-secondary-sm"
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
