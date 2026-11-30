'use client';

import { useState } from 'react';
import type { Attribute, AttributeDisplayType, Category } from '@/modules/catalog/domain/entities';
import { slugifyText } from './variant-matrix-builder';

export function QuickCategoryModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (category: Category) => void;
}) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim() || slugifyText(name),
          description: description.trim() || null,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Erro ao criar categoria.');
        return;
      }
      onCreated(data);
      setName('');
      setSlug('');
      setSlugEdited(false);
      setDescription('');
      onClose();
    } catch {
      setError('Falha ao conectar com o servidor.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-category-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-md rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6 shadow-float">
        <div className="mb-4 flex items-center justify-between">
          <h3 id="quick-category-title" className="text-lg font-semibold text-[#222222]">
            Nova Categoria
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-[#6a6a6a] hover:text-[#222222]"
          >
            Fechar
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-3 py-2 text-sm text-[#c13515]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="qc-name" className="block text-xs font-semibold text-[#6a6a6a]">
              Nome
            </label>
            <input
              id="qc-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                const nextName = e.target.value;
                setName(nextName);
                if (!slugEdited) setSlug(slugifyText(nextName));
              }}
              placeholder="Ex.: Jaquetas"
              className="input-field-compact mt-1"
            />
          </div>

          <div>
            <label htmlFor="qc-slug" className="block text-xs font-semibold text-[#6a6a6a]">
              Slug
            </label>
            <input
              id="qc-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugEdited(true);
              }}
              placeholder="jaquetas"
              className="input-field-compact mt-1"
            />
          </div>

          <div>
            <label htmlFor="qc-desc" className="block text-xs font-semibold text-[#6a6a6a]">
              Descrição (opcional)
            </label>
            <input
              id="qc-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field-compact mt-1"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary-sm">
              Cancelar
            </button>
            <button type="submit" disabled={submitting} className="btn-primary-sm">
              {submitting ? 'Salvando...' : 'Criar Categoria'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AttributeValueDraft {
  value: string;
  slug: string;
  colorHex: string;
}

export function QuickAttributeModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (attribute: Attribute) => void;
}) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [displayType, setDisplayType] = useState<AttributeDisplayType>('TEXT');
  const [values, setValues] = useState<AttributeValueDraft[]>([
    { value: '', slug: '', colorHex: '#222222' },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  function updateValueRow(index: number, patch: Partial<AttributeValueDraft>) {
    setValues((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        const next = { ...row, ...patch };
        if (patch.value !== undefined && !patch.slug) {
          next.slug = slugifyText(patch.value);
        }
        return next;
      }),
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const cleanedValues = values
        .filter((v) => v.value.trim().length > 0)
        .map((v) => ({
          value: v.value.trim(),
          slug: v.slug.trim() || slugifyText(v.value),
          colorHex: displayType === 'COLOR_SWATCH' ? v.colorHex : null,
        }));

      const res = await fetch('/api/admin/attributes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim() || slugifyText(name),
          displayType,
          values: cleanedValues,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Erro ao criar atributo.');
        return;
      }
      onCreated(data);
      setName('');
      setSlug('');
      setSlugEdited(false);
      setDisplayType('TEXT');
      setValues([{ value: '', slug: '', colorHex: '#222222' }]);
      onClose();
    } catch {
      setError('Falha ao conectar com o servidor.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-attribute-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6 shadow-float">
        <div className="mb-4 flex items-center justify-between">
          <h3 id="quick-attribute-title" className="text-lg font-semibold text-[#222222]">
            Novo Atributo
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-[#6a6a6a] hover:text-[#222222]"
          >
            Fechar
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-3 py-2 text-sm text-[#c13515]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="qa-name" className="block text-xs font-semibold text-[#6a6a6a]">
                Nome
              </label>
              <input
                id="qa-name"
                type="text"
                required
                value={name}
                onChange={(e) => {
                  const nextName = e.target.value;
                  setName(nextName);
                  if (!slugEdited) setSlug(slugifyText(nextName));
                }}
                placeholder="Ex.: Material"
                className="input-field-compact mt-1"
              />
            </div>
            <div>
              <label htmlFor="qa-slug" className="block text-xs font-semibold text-[#6a6a6a]">
                Slug
              </label>
              <input
                id="qa-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugEdited(true);
                }}
                placeholder="material"
                className="input-field-compact mt-1"
              />
            </div>
          </div>

          <div>
            <label htmlFor="qa-type" className="block text-xs font-semibold text-[#6a6a6a]">
              Tipo de exibição
            </label>
            <select
              id="qa-type"
              value={displayType}
              onChange={(e) => setDisplayType(e.target.value as AttributeDisplayType)}
              className="input-field-compact mt-1"
            >
              <option value="TEXT">Texto (P, M, 500ml...)</option>
              <option value="COLOR_SWATCH">Amostra de Cor (Swatch)</option>
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6a6a6a]">Valores</span>
              <button
                type="button"
                onClick={() =>
                  setValues((prev) => [...prev, { value: '', slug: '', colorHex: '#222222' }])
                }
                className="text-xs font-semibold text-[#ff385c] hover:underline"
              >
                + Adicionar valor
              </button>
            </div>

            {values.map((row, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={row.value}
                  onChange={(e) => updateValueRow(idx, { value: e.target.value })}
                  placeholder="Valor (ex.: Algodão)"
                  className="input-field-compact flex-1"
                />
                {displayType === 'COLOR_SWATCH' && (
                  <input
                    type="color"
                    value={row.colorHex}
                    onChange={(e) => updateValueRow(idx, { colorHex: e.target.value })}
                    aria-label="Cor hexadecimal"
                    className="h-9 w-12 cursor-pointer rounded border border-[#dddddd] p-0.5"
                  />
                )}
                {values.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setValues((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-xs text-[#c13515] hover:underline"
                  >
                    Remover
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary-sm">
              Cancelar
            </button>
            <button type="submit" disabled={submitting} className="btn-primary-sm">
              {submitting ? 'Salvando...' : 'Criar Atributo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
