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
        <div
          role="alert"
          className="rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-4 py-3 text-sm text-[#c13515]"
        >
          {error}
        </div>
      )}

      <div className="grid gap-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6 md:grid-cols-2">
        <div>
          <label htmlFor="prod-title" className="block text-xs font-semibold text-[#6a6a6a]">
            Título
          </label>
          <input
            id="prod-title"
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slug) setSlug(slugify(e.target.value));
            }}
            className="input-field-compact mt-1.5"
          />
        </div>
        <div>
          <label htmlFor="prod-slug" className="block text-xs font-semibold text-[#6a6a6a]">
            Slug (URL)
          </label>
          <input
            id="prod-slug"
            required
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            className="input-field-compact mt-1.5 font-mono"
          />
        </div>
        <div>
          <label htmlFor="prod-cat" className="block text-xs font-semibold text-[#6a6a6a]">
            Categoria
          </label>
          <select
            id="prod-cat"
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
        <div>
          <label htmlFor="prod-status" className="block text-xs font-semibold text-[#6a6a6a]">
            Status
          </label>
          <select
            id="prod-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'DRAFT')}
            className="input-field-compact mt-1.5"
          >
            <option value="ACTIVE">Ativo (publicado na loja)</option>
            <option value="DRAFT">Rascunho</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="prod-desc" className="block text-xs font-semibold text-[#6a6a6a]">
            Descrição
          </label>
          <textarea
            id="prod-desc"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-field mt-1.5 min-h-24"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="prod-img" className="block text-xs font-semibold text-[#6a6a6a]">
            URL da Imagem Principal (opcional)
          </label>
          <input
            id="prod-img"
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://..."
            className="input-field-compact mt-1.5"
          />
        </div>
      </div>

      <div className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#222222]">
            Variantes &amp; Estoque Inicial
          </h2>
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
              className={`rounded-full border px-3.5 py-1.5 font-medium transition ${
                productMode === 'SIMPLE'
                  ? 'border-[#222222] bg-[#222222] text-[#ffffff]'
                  : 'border-[#dddddd] bg-[#ffffff] text-[#222222] hover:border-[#222222]'
              }`}
            >
              Produto Simples
            </button>
            <button
              type="button"
              onClick={() => setProductMode('VARIABLE')}
              className={`rounded-full border px-3.5 py-1.5 font-medium transition ${
                productMode === 'VARIABLE'
                  ? 'border-[#222222] bg-[#222222] text-[#ffffff]'
                  : 'border-[#dddddd] bg-[#ffffff] text-[#222222] hover:border-[#222222]'
              }`}
            >
              Produto Variável (Matriz)
            </button>
          </div>
        </div>

        {productMode === 'VARIABLE' && (
          <div className="space-y-4 rounded-[14px] border border-[#ebebeb] bg-[#f7f7f7] p-5">
            <p className="text-xs font-medium text-[#6a6a6a]">
              Selecione os valores de atributos e clique em gerar matriz:
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              {attributes.map((attr) => (
                <div key={attr.id}>
                  <p className="text-xs font-semibold text-[#222222]">{attr.name}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {attr.values.map((val) => {
                      const active = (selectedValues[attr.id] ?? []).includes(val.id);
                      return (
                        <button
                          key={val.id}
                          type="button"
                          onClick={() => toggleAttrValue(attr.id, val.id)}
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                            active
                              ? 'border-[#222222] bg-[#222222] text-[#ffffff]'
                              : 'border-[#dddddd] bg-[#ffffff] text-[#222222] hover:border-[#222222]'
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
            <button type="button" onClick={handleGenerateMatrix} className="btn-secondary-sm">
              Gerar Matriz de Variantes
            </button>
          </div>
        )}

        <div tabIndex={0} role="region" aria-label="Variantes do produto" className="table-wrapper">
          <table className="text-left text-xs">
            <thead>
              <tr>
                <th className="px-3 py-2.5">Combinação</th>
                <th className="px-3 py-2.5">SKU</th>
                <th className="px-3 py-2.5">Preço (R$)</th>
                <th className="px-3 py-2.5">Peso (g)</th>
                <th className="px-3 py-2.5">A×L×C (cm)</th>
                <th className="px-3 py-2.5">Estoque</th>
                <th className="px-3 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {variants.map((variant, idx) => (
                <tr key={variant.key}>
                  <td className="px-3 py-2.5 font-medium text-[#222222]">{variant.label}</td>
                  <td className="px-3 py-2.5">
                    <input
                      required
                      aria-label={`SKU de ${variant.label}`}
                      value={variant.sku}
                      onChange={(e) => updateVariant(idx, 'sku', e.target.value)}
                      className="input-field-compact w-32 font-mono text-xs"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      required
                      aria-label={`Preço de ${variant.label}`}
                      value={variant.priceReais}
                      onChange={(e) => updateVariant(idx, 'priceReais', e.target.value)}
                      className="input-field-compact w-20 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      required
                      type="number"
                      min={1}
                      aria-label={`Peso de ${variant.label}`}
                      value={variant.weightGrams}
                      onChange={(e) => updateVariant(idx, 'weightGrams', e.target.value)}
                      className="input-field-compact w-16 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-1">
                      <input
                        required
                        type="number"
                        min={1}
                        aria-label={`Altura de ${variant.label}`}
                        value={variant.heightCm}
                        onChange={(e) => updateVariant(idx, 'heightCm', e.target.value)}
                        className="input-field-compact w-12 px-1.5 text-xs"
                      />
                      <input
                        required
                        type="number"
                        min={1}
                        aria-label={`Largura de ${variant.label}`}
                        value={variant.widthCm}
                        onChange={(e) => updateVariant(idx, 'widthCm', e.target.value)}
                        className="input-field-compact w-12 px-1.5 text-xs"
                      />
                      <input
                        required
                        type="number"
                        min={1}
                        aria-label={`Comprimento de ${variant.label}`}
                        value={variant.lengthCm}
                        onChange={(e) => updateVariant(idx, 'lengthCm', e.target.value)}
                        className="input-field-compact w-12 px-1.5 text-xs"
                      />
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      required
                      type="number"
                      min={0}
                      aria-label={`Estoque de ${variant.label}`}
                      value={variant.initialStock}
                      onChange={(e) => updateVariant(idx, 'initialStock', e.target.value)}
                      className="input-field-compact w-16 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeVariant(idx)}
                        className="font-medium text-[#c13515] hover:underline"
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
        <button type="button" onClick={() => router.back()} className="btn-secondary-sm">
          Cancelar
        </button>
        <button type="submit" disabled={submitting} className="btn-primary-sm">
          {submitting ? 'Salvando...' : 'Salvar Produto'}
        </button>
      </div>
    </form>
  );
}
