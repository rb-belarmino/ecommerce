'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Attribute, Category } from '@/modules/catalog/domain/entities';

interface VariantDraft {
  key: string;
  label: string;
  attributeValueIds: string[];
  sku: string;
  priceReais: string;
  weightGrams: string;
  heightCm: string;
  widthCm: string;
  lengthCm: string;
  initialStock: string;
}

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function cartesian<T>(arrays: T[][]): T[][] {
  return arrays.reduce<T[][]>(
    (acc, curr) => acc.flatMap((prev) => curr.map((item) => [...prev, item])),
    [[]],
  );
}

export function NewProductForm({
  categories,
  attributes,
}: {
  categories: Category[];
  attributes: Attribute[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [status, setStatus] = useState<'ACTIVE' | 'DRAFT'>('ACTIVE');
  const [imageUrl, setImageUrl] = useState('');
  const [productMode, setProductMode] = useState<'SIMPLE' | 'VARIABLE'>('VARIABLE');

  const [selectedValues, setSelectedValues] = useState<Record<string, string[]>>({});
  const [variants, setVariants] = useState<VariantDraft[]>([
    {
      key: 'default',
      label: 'Variante Padrão',
      attributeValueIds: [],
      sku: '',
      priceReais: '99.90',
      weightGrams: '300',
      heightCm: '5',
      widthCm: '15',
      lengthCm: '20',
      initialStock: '10',
    },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleAttrValue(attributeId: string, valueId: string) {
    setSelectedValues((prev) => {
      const current = prev[attributeId] ?? [];
      const next = current.includes(valueId)
        ? current.filter((id) => id !== valueId)
        : [...current, valueId];
      return { ...prev, [attributeId]: next };
    });
  }

  function handleGenerateMatrix() {
    const groups = attributes
      .map((attr) =>
        attr.values
          .filter((v) => (selectedValues[attr.id] ?? []).includes(v.id))
          .map((v) => ({ attrName: attr.name, valueId: v.id, valueLabel: v.value, slug: v.slug })),
      )
      .filter((g) => g.length > 0);

    if (groups.length === 0) {
      setError('Selecione ao menos um valor de atributo para gerar a matriz.');
      return;
    }

    setError(null);
    const combos = cartesian(groups);
    const baseSku = (slug || slugify(title) || 'PROD').toUpperCase().slice(0, 12);
    setVariants(
      combos.map((combo, idx) => {
        const suffix = combo.map((c) => c.slug.toUpperCase()).join('-');
        return {
          key: combo.map((c) => c.valueId).sort().join('|'),
          label: combo.map((c) => `${c.attrName}: ${c.valueLabel}`).join(' / '),
          attributeValueIds: combo.map((c) => c.valueId),
          sku: `${baseSku}-${suffix}-${idx + 1}`,
          priceReais: '99.90',
          weightGrams: '300',
          heightCm: '5',
          widthCm: '15',
          lengthCm: '20',
          initialStock: '10',
        };
      }),
    );
  }

  function updateVariant(idx: number, field: keyof VariantDraft, value: string) {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v)));
  }

  function removeVariant(idx: number) {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!categoryId) {
      setError('Selecione uma categoria.');
      return;
    }
    if (variants.length === 0) {
      setError('Adicione ao menos uma variante.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title,
        slug: slug || slugify(title),
        description,
        status,
        categoryId,
        defaultImages: imageUrl.trim()
          ? [{ url: imageUrl.trim(), altText: title, sortOrder: 0, isPrimary: true }]
          : [],
        variants: variants.map((v) => ({
          sku: v.sku.trim(),
          priceCents: Math.round(Number(v.priceReais.replace(',', '.')) * 100),
          weightGrams: Number(v.weightGrams),
          heightCm: Number(v.heightCm),
          widthCm: Number(v.widthCm),
          lengthCm: Number(v.lengthCm),
          isActive: true,
          attributeValueIds: productMode === 'SIMPLE' ? [] : v.attributeValueIds,
          images: [],
          initialStock: Number(v.initialStock) || 0,
        })),
      };

      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Erro ao cadastrar produto.');
        return;
      }

      router.push(`/admin/products/${data.id}`);
      router.refresh();
    } catch {
      setError('Falha de comunicação ao salvar o produto.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-700">Título</label>
          <input
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slug) setSlug(slugify(e.target.value));
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Slug (URL)</label>
          <input
            required
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
          />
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
        <div>
          <label className="block text-xs font-semibold text-slate-700">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'DRAFT')}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="ACTIVE">Ativo (publicado na loja)</option>
            <option value="DRAFT">Rascunho</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700">Descrição</label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700">
            URL da Imagem Principal (opcional)
          </label>
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Variantes &amp; Estoque Inicial</h2>
          <div className="flex gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setProductMode('SIMPLE');
                setVariants([
                  {
                    key: 'default',
                    label: 'Variante Padrão',
                    attributeValueIds: [],
                    sku: `${(slug || slugify(title) || 'PROD').toUpperCase().slice(0, 12)}-UN`,
                    priceReais: '99.90',
                    weightGrams: '300',
                    heightCm: '5',
                    widthCm: '15',
                    lengthCm: '20',
                    initialStock: '10',
                  },
                ]);
              }}
              className={`rounded-lg px-3 py-1.5 font-medium ${
                productMode === 'SIMPLE'
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-300 text-slate-700'
              }`}
            >
              Produto Simples
            </button>
            <button
              type="button"
              onClick={() => setProductMode('VARIABLE')}
              className={`rounded-lg px-3 py-1.5 font-medium ${
                productMode === 'VARIABLE'
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-300 text-slate-700'
              }`}
            >
              Produto Variável (Matriz)
            </button>
          </div>
        </div>

        {productMode === 'VARIABLE' && (
          <div className="space-y-3 rounded-lg border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-600">
              Selecione os valores de atributos e clique em gerar matriz:
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              {attributes.map((attr) => (
                <div key={attr.id}>
                  <p className="text-xs font-semibold text-slate-800">{attr.name}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {attr.values.map((val) => {
                      const active = (selectedValues[attr.id] ?? []).includes(val.id);
                      return (
                        <button
                          key={val.id}
                          type="button"
                          onClick={() => toggleAttrValue(attr.id, val.id)}
                          className={`rounded-md border px-2.5 py-1 text-xs ${
                            active
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-300 bg-white text-slate-700'
                          }`}
                        >
                          {val.value}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={handleGenerateMatrix}
              className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-600"
            >
              Gerar Matriz de Variantes
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-2">Combinação</th>
                <th className="py-2 pr-2">SKU</th>
                <th className="py-2 pr-2">Preço (R$)</th>
                <th className="py-2 pr-2">Peso (g)</th>
                <th className="py-2 pr-2">A×L×C (cm)</th>
                <th className="py-2 pr-2">Estoque</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {variants.map((variant, idx) => (
                <tr key={variant.key}>
                  <td className="py-2 pr-2 font-medium text-slate-800">{variant.label}</td>
                  <td className="py-2 pr-2">
                    <input
                      required
                      value={variant.sku}
                      onChange={(e) => updateVariant(idx, 'sku', e.target.value)}
                      className="w-32 rounded border border-slate-300 px-2 py-1 font-mono"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      required
                      value={variant.priceReais}
                      onChange={(e) => updateVariant(idx, 'priceReais', e.target.value)}
                      className="w-20 rounded border border-slate-300 px-2 py-1"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      required
                      type="number"
                      min={1}
                      value={variant.weightGrams}
                      onChange={(e) => updateVariant(idx, 'weightGrams', e.target.value)}
                      className="w-16 rounded border border-slate-300 px-2 py-1"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <div className="flex gap-1">
                      <input
                        required
                        type="number"
                        min={1}
                        value={variant.heightCm}
                        onChange={(e) => updateVariant(idx, 'heightCm', e.target.value)}
                        className="w-12 rounded border border-slate-300 px-1 py-1"
                      />
                      <input
                        required
                        type="number"
                        min={1}
                        value={variant.widthCm}
                        onChange={(e) => updateVariant(idx, 'widthCm', e.target.value)}
                        className="w-12 rounded border border-slate-300 px-1 py-1"
                      />
                      <input
                        required
                        type="number"
                        min={1}
                        value={variant.lengthCm}
                        onChange={(e) => updateVariant(idx, 'lengthCm', e.target.value)}
                        className="w-12 rounded border border-slate-300 px-1 py-1"
                      />
                    </div>
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      required
                      type="number"
                      min={0}
                      value={variant.initialStock}
                      onChange={(e) => updateVariant(idx, 'initialStock', e.target.value)}
                      className="w-16 rounded border border-slate-300 px-2 py-1"
                    />
                  </td>
                  <td className="py-2 text-right">
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeVariant(idx)}
                        className="text-red-600 hover:underline"
                      >
                        Remover
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {submitting ? 'Salvando...' : 'Salvar Produto'}
        </button>
      </div>
    </form>
  );
}
