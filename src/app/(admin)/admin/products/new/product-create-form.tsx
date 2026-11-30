'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Attribute, Category, ProductStatus } from '@/modules/catalog/domain/entities';
import { ProductImagesEditor } from '../_components/product-images-editor';
import { QuickAttributeModal, QuickCategoryModal } from './quick-taxonomy-modals';
import {
  buildSimpleVariantRow,
  DEFAULT_VARIANT_VALUES,
  mergeVariantMatrix,
  parseReaisToCents,
  type ProductImageDraft,
  type SelectedAttributeGroup,
  slugifyText,
  type VariantFormRow,
} from './variant-matrix-builder';

type ProductMode = 'SIMPLE' | 'VARIABLE';

export function ProductCreateForm({
  initialCategories,
  initialAttributes,
}: {
  initialCategories: Category[];
  initialAttributes: Attribute[];
}) {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [attributes, setAttributes] = useState<Attribute[]>(initialAttributes);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [categoryId, setCategoryId] = useState(initialCategories[0]?.id ?? '');
  const [status, setStatus] = useState<ProductStatus>('DRAFT');
  const [description, setDescription] = useState('');
  const [defaultImages, setDefaultImages] = useState<ProductImageDraft[]>([]);

  const [mode, setMode] = useState<ProductMode>('SIMPLE');
  const [selectedValueIdsByAttr, setSelectedValueIdsByAttr] = useState<Record<string, string[]>>({});
  const [variants, setVariants] = useState<VariantFormRow[]>(() => [buildSimpleVariantRow('')]);

  const [bulkPrice, setBulkPrice] = useState(DEFAULT_VARIANT_VALUES.priceReais);
  const [bulkStock, setBulkStock] = useState(DEFAULT_VARIANT_VALUES.initialStock);
  const [bulkWeight, setBulkWeight] = useState(DEFAULT_VARIANT_VALUES.weightGrams);
  const [bulkHeight, setBulkHeight] = useState(DEFAULT_VARIANT_VALUES.heightCm);
  const [bulkWidth, setBulkWidth] = useState(DEFAULT_VARIANT_VALUES.widthCm);
  const [bulkLength, setBulkLength] = useState(DEFAULT_VARIANT_VALUES.lengthCm);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [attributeModalOpen, setAttributeModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (!slugEdited) {
      const nextSlug = slugifyText(nextTitle);
      setSlug(nextSlug);
    }
  }

  function handleModeChange(nextMode: ProductMode) {
    setMode(nextMode);
    setError(null);
    if (nextMode === 'SIMPLE') {
      setVariants([buildSimpleVariantRow(slug)]);
    } else {
      setVariants([]);
    }
  }

  function toggleAttributeValue(attributeId: string, valueId: string) {
    setSelectedValueIdsByAttr((prev) => {
      const current = prev[attributeId] ?? [];
      const exists = current.includes(valueId);
      const updated = exists ? current.filter((id) => id !== valueId) : [...current, valueId];
      return { ...prev, [attributeId]: updated };
    });
  }

  function handleGenerateMatrix() {
    setError(null);
    const groups: SelectedAttributeGroup[] = attributes
      .map((attr) => {
        const chosen = selectedValueIdsByAttr[attr.id] ?? [];
        return {
          attributeId: attr.id,
          attributeName: attr.name,
          values: attr.values
            .filter((v) => chosen.includes(v.id))
            .map((v) => ({ id: v.id, value: v.value, slug: v.slug })),
        };
      })
      .filter((g) => g.values.length > 0);

    if (groups.length === 0) {
      setError('Selecione ao menos um valor de atributo para gerar a matriz de variantes.');
      return;
    }

    const merged = mergeVariantMatrix(variants, groups, slug, {
      priceReais: bulkPrice,
      initialStock: bulkStock,
      weightGrams: bulkWeight,
      heightCm: bulkHeight,
      widthCm: bulkWidth,
      lengthCm: bulkLength,
    });
    setVariants(merged);
  }

  function applyBulkToAll() {
    setVariants((prev) =>
      prev.map((row) => ({
        ...row,
        priceReais: bulkPrice,
        initialStock: bulkStock,
        weightGrams: bulkWeight,
        heightCm: bulkHeight,
        widthCm: bulkWidth,
        lengthCm: bulkLength,
      })),
    );
  }

  function updateVariantRow(index: number, patch: Partial<VariantFormRow>) {
    setVariants((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  }

  function removeVariantRow(index: number) {
    setVariants((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!categoryId) {
      setError('Selecione ou crie uma categoria antes de salvar.');
      return;
    }
    if (variants.length === 0) {
      setError('Gere ou informe ao menos 1 variante para o produto.');
      return;
    }

    const mappedVariants = [];
    for (const row of variants) {
      const priceCents = parseReaisToCents(row.priceReais);
      if (!priceCents) {
        setError(`Preço inválido na variante "${row.label}".`);
        return;
      }

      let promoPriceCents: number | null = null;
      if (row.promoPriceReais.trim()) {
        promoPriceCents = parseReaisToCents(row.promoPriceReais);
        if (!promoPriceCents) {
          setError(`Preço promocional inválido na variante "${row.label}".`);
          return;
        }
        if (promoPriceCents >= priceCents) {
          setError(`Preço promocional deve ser menor que o regular em "${row.label}".`);
          return;
        }
      }

      const initialStock = Number(row.initialStock || '0');
      if (!Number.isInteger(initialStock) || initialStock < 0) {
        setError(`Estoque inicial inválido na variante "${row.label}".`);
        return;
      }

      const weightGrams = Math.trunc(Number(row.weightGrams));
      const heightCm = Math.trunc(Number(row.heightCm));
      const widthCm = Math.trunc(Number(row.widthCm));
      const lengthCm = Math.trunc(Number(row.lengthCm));

      if (weightGrams <= 0 || heightCm <= 0 || widthCm <= 0 || lengthCm <= 0) {
        setError(`Peso e dimensões devem ser maiores que zero em "${row.label}".`);
        return;
      }

      mappedVariants.push({
        sku: row.sku.trim(),
        priceCents,
        promoPriceCents,
        initialStock,
        weightGrams,
        heightCm,
        widthCm,
        lengthCm,
        isActive: row.isActive,
        attributeValueIds: row.attributeValueIds,
        images: row.images.map((img, idx) => ({
          url: img.url.trim(),
          altText: img.altText.trim() || null,
          sortOrder: idx,
          isPrimary: img.isPrimary,
        })),
      });
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          slug: slug.trim() || slugifyText(title),
          description: description.trim(),
          status,
          categoryId,
          defaultImages: defaultImages.map((img, idx) => ({
            url: img.url.trim(),
            altText: img.altText.trim() || null,
            sortOrder: idx,
            isPrimary: img.isPrimary,
          })),
          variants: mappedVariants,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Não foi possível cadastrar o produto.');
        return;
      }

      router.push('/admin/products');
      router.refresh();
    } catch {
      setError('Falha ao conectar com o servidor ao salvar o produto.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-[#c13515]/30 bg-[#fff5f5] px-4 py-3 text-sm text-[#c13515]"
          >
            {error}
          </div>
        )}

        {/* Dados Básicos */}
        <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
          <h2 className="text-base font-semibold text-[#222222]">Informações Básicas</h2>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="prod-title" className="block text-xs font-semibold text-[#6a6a6a]">
                Título do Produto
              </label>
              <input
                id="prod-title"
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Ex.: Camiseta Básica Algodão"
                className="input-field-compact mt-1"
              />
            </div>

            <div>
              <label htmlFor="prod-slug" className="block text-xs font-semibold text-[#6a6a6a]">
                Slug (URL)
              </label>
              <input
                id="prod-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugEdited(true);
                }}
                placeholder="camiseta-basica-algodao"
                className="input-field-compact mt-1"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="prod-category" className="text-xs font-semibold text-[#6a6a6a]">
                  Categoria
                </label>
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(true)}
                  className="text-xs font-semibold text-[#ff385c] hover:underline"
                >
                  + Nova categoria
                </button>
              </div>
              <select
                id="prod-category"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="input-field-compact mt-1"
              >
                {categories.length === 0 ? (
                  <option value="">Nenhuma categoria cadastrada</option>
                ) : (
                  categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label htmlFor="prod-status" className="block text-xs font-semibold text-[#6a6a6a]">
                Status de Publicação
              </label>
              <select
                id="prod-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="input-field-compact mt-1"
              >
                <option value="DRAFT">Rascunho (oculto na loja)</option>
                <option value="ACTIVE">Ativo (visível na loja)</option>
                <option value="ARCHIVED">Arquivado</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-semibold text-[#6a6a6a]">
              Descrição
            </label>
            <textarea
              id="prod-desc"
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva materiais, caimento, diferenciais e cuidados..."
              className="input-field-compact mt-1 min-h-24 py-2"
            />
          </div>
        </section>

        {/* Imagens */}
        <ProductImagesEditor images={defaultImages} onChange={setDefaultImages} />

        {/* Variantes */}
        <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#222222]">Variantes &amp; Estoque</h2>
              <p className="text-xs text-[#6a6a6a]">
                Escolha entre produto simples (sem variações) ou produto variável com matriz de atributos.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleModeChange('SIMPLE')}
                className={mode === 'SIMPLE' ? 'btn-primary-sm' : 'btn-secondary-sm'}
              >
                Produto Simples
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('VARIABLE')}
                className={mode === 'VARIABLE' ? 'btn-primary-sm' : 'btn-secondary-sm'}
              >
                Produto Variável
              </button>
            </div>
          </div>

          {mode === 'VARIABLE' && (
            <div className="space-y-4 rounded-xl border border-[#ebebeb] bg-[#f7f7f7] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#6a6a6a]">
                  Selecione os atributos e valores
                </span>
                <button
                  type="button"
                  onClick={() => setAttributeModalOpen(true)}
                  className="text-xs font-semibold text-[#ff385c] hover:underline"
                >
                  + Novo atributo
                </button>
              </div>

              {attributes.length === 0 ? (
                <p className="text-xs text-[#6a6a6a]">
                  Nenhum atributo cadastrado. Clique em &ldquo;+ Novo atributo&rdquo; para criar.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {attributes.map((attr) => {
                    const selected = selectedValueIdsByAttr[attr.id] ?? [];
                    return (
                      <div
                        key={attr.id}
                        className="rounded-lg border border-[#dddddd] bg-[#ffffff] p-3"
                      >
                        <p className="text-xs font-semibold text-[#222222]">{attr.name}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {attr.values.map((val) => {
                            const checked = selected.includes(val.id);
                            return (
                              <label
                                key={val.id}
                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition ${
                                  checked
                                    ? 'border-[#222222] bg-[#222222] text-[#ffffff]'
                                    : 'border-[#dddddd] bg-[#ffffff] text-[#222222] hover:bg-[#f7f7f7]'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleAttributeValue(attr.id, val.id)}
                                  className="sr-only"
                                />
                                {attr.displayType === 'COLOR_SWATCH' && val.colorHex && (
                                  <span
                                    className="inline-block h-3 w-3 rounded-full border border-black/20"
                                    style={{ backgroundColor: val.colorHex }}
                                  />
                                )}
                                <span>{val.value}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleGenerateMatrix}
                  className="btn-primary-sm"
                >
                  Gerar Matriz de Variantes
                </button>
              </div>
            </div>
          )}

          {/* Barra Aplicar a todas */}
          {variants.length > 1 && (
            <div className="rounded-xl border border-[#ebebeb] bg-[#f7f7f7] p-3">
              <p className="mb-2 text-xs font-semibold text-[#222222]">
                Aplicar valores em massa para todas as variantes
              </p>
              <div className="grid gap-2 sm:grid-cols-7">
                <input
                  type="text"
                  value={bulkPrice}
                  onChange={(e) => setBulkPrice(e.target.value)}
                  placeholder="Preço (R$)"
                  aria-label="Preço padrão em reais"
                  className="input-field-compact text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={bulkStock}
                  onChange={(e) => setBulkStock(e.target.value)}
                  placeholder="Estoque"
                  aria-label="Estoque inicial padrão"
                  className="input-field-compact text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={bulkWeight}
                  onChange={(e) => setBulkWeight(e.target.value)}
                  placeholder="Peso (g)"
                  aria-label="Peso padrão em gramas"
                  className="input-field-compact text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={bulkHeight}
                  onChange={(e) => setBulkHeight(e.target.value)}
                  placeholder="Alt (cm)"
                  aria-label="Altura padrão em cm"
                  className="input-field-compact text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={bulkWidth}
                  onChange={(e) => setBulkWidth(e.target.value)}
                  placeholder="Larg (cm)"
                  aria-label="Largura padrão em cm"
                  className="input-field-compact text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={bulkLength}
                  onChange={(e) => setBulkLength(e.target.value)}
                  placeholder="Comp (cm)"
                  aria-label="Comprimento padrão em cm"
                  className="input-field-compact text-xs"
                />
                <button type="button" onClick={applyBulkToAll} className="btn-secondary-sm">
                  Aplicar
                </button>
              </div>
            </div>
          )}

          {/* Lista de Variantes */}
          {variants.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#dddddd] px-4 py-6 text-center text-xs text-[#6a6a6a]">
              Selecione os atributos acima e clique em &ldquo;Gerar Matriz de Variantes&rdquo;.
            </p>
          ) : (
            <div className="space-y-3">
              {variants.map((row, idx) => (
                <div
                  key={row.combinationKey}
                  className="space-y-3 rounded-xl border border-[#dddddd] bg-[#ffffff] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ebebeb] pb-2">
                    <span className="text-sm font-semibold text-[#222222]">{row.label}</span>
                    <div className="flex items-center gap-4">
                      <label className="inline-flex items-center gap-1.5 text-xs text-[#3f3f3f]">
                        <input
                          type="checkbox"
                          checked={row.isActive}
                          onChange={(e) => updateVariantRow(idx, { isActive: e.target.checked })}
                        />
                        Ativa
                      </label>
                      {variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeVariantRow(idx)}
                          className="text-xs font-semibold text-[#c13515] hover:underline"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-4 lg:grid-cols-8">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#6a6a6a]">SKU</label>
                      <input
                        type="text"
                        required
                        value={row.sku}
                        onChange={(e) => updateVariantRow(idx, { sku: e.target.value })}
                        className="input-field-compact mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#6a6a6a]">
                        Preço (R$)
                      </label>
                      <input
                        type="text"
                        required
                        value={row.priceReais}
                        onChange={(e) => updateVariantRow(idx, { priceReais: e.target.value })}
                        className="input-field-compact mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#6a6a6a]">
                        Promo (R$)
                      </label>
                      <input
                        type="text"
                        value={row.promoPriceReais}
                        onChange={(e) => updateVariantRow(idx, { promoPriceReais: e.target.value })}
                        placeholder="Opcional"
                        className="input-field-compact mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#6a6a6a]">
                        Estoque inicial
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={row.initialStock}
                        onChange={(e) => updateVariantRow(idx, { initialStock: e.target.value })}
                        className="input-field-compact mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#6a6a6a]">
                        Peso (g)
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={row.weightGrams}
                        onChange={(e) => updateVariantRow(idx, { weightGrams: e.target.value })}
                        className="input-field-compact mt-1 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1 sm:col-span-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6a6a6a]">A</label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={row.heightCm}
                          onChange={(e) => updateVariantRow(idx, { heightCm: e.target.value })}
                          className="input-field-compact mt-1 px-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6a6a6a]">L</label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={row.widthCm}
                          onChange={(e) => updateVariantRow(idx, { widthCm: e.target.value })}
                          className="input-field-compact mt-1 px-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6a6a6a]">C</label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={row.lengthCm}
                          onChange={(e) => updateVariantRow(idx, { lengthCm: e.target.value })}
                          className="input-field-compact mt-1 px-1.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/products')}
            className="btn-secondary-sm"
          >
            Cancelar
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Salvando produto...' : 'Cadastrar Produto'}
          </button>
        </div>
      </form>

      <QuickCategoryModal
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        onCreated={(cat) => {
          setCategories((prev) => [...prev, cat]);
          setCategoryId(cat.id);
        }}
      />

      <QuickAttributeModal
        open={attributeModalOpen}
        onClose={() => setAttributeModalOpen(false)}
        onCreated={(attr) => {
          setAttributes((prev) => [...prev, attr]);
        }}
      />
    </>
  );
}
