'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Category, Product, ProductStatus } from '@/modules/catalog/domain/entities';
import { ProductImagesEditor } from '../_components/product-images-editor';
import { parseReaisToCents, type ProductImageDraft } from '../new/variant-matrix-builder';

interface VariantStockState {
  availableQuantity: number;
  reservedQuantity: number;
}

interface EditableVariantRow {
  id: string;
  sku: string;
  label: string;
  priceReais: string;
  promoPriceReais: string;
  weightGrams: string;
  heightCm: string;
  widthCm: string;
  lengthCm: string;
  isActive: boolean;
}

function centsToReaisInput(cents: number | null): string {
  if (cents == null) return '';
  return (cents / 100).toFixed(2).replace('.', ',');
}

export function ProductEditForm({
  product,
  categories,
  initialStockByVariant,
}: {
  product: Product;
  categories: Category[];
  initialStockByVariant: Record<string, VariantStockState>;
}) {
  const router = useRouter();

  const [title, setTitle] = useState(product.title);
  const [categoryId, setCategoryId] = useState(product.categoryId);
  const [status, setStatus] = useState<ProductStatus>(product.status);
  const [description, setDescription] = useState(product.description);
  const [defaultImages, setDefaultImages] = useState<ProductImageDraft[]>(() =>
    [...product.defaultImages]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((img) => ({
        url: img.url,
        altText: img.altText ?? '',
        sortOrder: img.sortOrder,
        isPrimary: img.isPrimary,
      })),
  );

  const [variants, setVariants] = useState<EditableVariantRow[]>(() =>
    product.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      label:
        v.attributeValues.length > 0
          ? v.attributeValues.map((av) => `${av.attributeName}: ${av.value}`).join(' • ')
          : 'Padrão',
      priceReais: centsToReaisInput(v.priceCents),
      promoPriceReais: centsToReaisInput(v.promoPriceCents),
      weightGrams: String(v.weightGrams),
      heightCm: String(v.heightCm),
      widthCm: String(v.widthCm),
      lengthCm: String(v.lengthCm),
      isActive: v.isActive,
    })),
  );

  const [stockByVariant, setStockByVariant] =
    useState<Record<string, VariantStockState>>(initialStockByVariant);
  const [stockDeltaByVariant, setStockDeltaByVariant] = useState<Record<string, string>>({});
  const [stockReasonByVariant, setStockReasonByVariant] = useState<Record<string, string>>({});
  const [adjustingVariantId, setAdjustingVariantId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function updateVariantRow(index: number, patch: Partial<EditableVariantRow>) {
    setVariants((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const mappedVariants = [];
    for (const row of variants) {
      const priceCents = parseReaisToCents(row.priceReais);
      if (!priceCents) {
        setError(`Preço inválido na variante ${row.sku}.`);
        return;
      }

      let promoPriceCents: number | null = null;
      if (row.promoPriceReais.trim()) {
        promoPriceCents = parseReaisToCents(row.promoPriceReais);
        if (!promoPriceCents) {
          setError(`Preço promocional inválido na variante ${row.sku}.`);
          return;
        }
        if (promoPriceCents >= priceCents) {
          setError(`Preço promocional deve ser menor que o regular na variante ${row.sku}.`);
          return;
        }
      }

      const weightGrams = Math.trunc(Number(row.weightGrams));
      const heightCm = Math.trunc(Number(row.heightCm));
      const widthCm = Math.trunc(Number(row.widthCm));
      const lengthCm = Math.trunc(Number(row.lengthCm));

      if (weightGrams <= 0 || heightCm <= 0 || widthCm <= 0 || lengthCm <= 0) {
        setError(`Peso e dimensões devem ser positivos na variante ${row.sku}.`);
        return;
      }

      mappedVariants.push({
        id: row.id,
        priceCents,
        promoPriceCents,
        weightGrams,
        heightCm,
        widthCm,
        lengthCm,
        isActive: row.isActive,
      });
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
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
        setError(data.error ?? 'Erro ao salvar alterações do produto.');
        return;
      }
      setSuccessMessage('Alterações salvas com sucesso.');
      router.refresh();
    } catch {
      setError('Falha ao conectar com o servidor.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAdjustStock(variantId: string) {
    setError(null);
    setSuccessMessage(null);
    const deltaRaw = Number(stockDeltaByVariant[variantId]);
    const reason = (stockReasonByVariant[variantId] ?? '').trim();

    if (!Number.isInteger(deltaRaw) || deltaRaw === 0) {
      setError('Informe uma quantidade inteira diferente de zero para o ajuste de estoque.');
      return;
    }
    if (reason.length < 3) {
      setError('Informe o motivo do ajuste de estoque (mínimo 3 caracteres).');
      return;
    }

    setAdjustingVariantId(variantId);
    try {
      const res = await fetch(`/api/admin/inventory/${variantId}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta: deltaRaw, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Erro ao ajustar estoque.');
        return;
      }
      setStockByVariant((prev) => ({
        ...prev,
        [variantId]: {
          availableQuantity: data.availableQuantity,
          reservedQuantity: data.reservedQuantity,
        },
      }));
      setStockDeltaByVariant((prev) => ({ ...prev, [variantId]: '' }));
      setStockReasonByVariant((prev) => ({ ...prev, [variantId]: '' }));
      setSuccessMessage('Estoque atualizado com sucesso.');
      router.refresh();
    } catch {
      setError('Falha ao conectar com o servidor.');
    } finally {
      setAdjustingVariantId(null);
    }
  }

  async function handleDeleteProduct() {
    setError(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Não foi possível excluir o produto.');
        setConfirmDeleteOpen(false);
        return;
      }
      router.push('/admin/products');
      router.refresh();
    } catch {
      setError('Falha ao conectar com o servidor ao excluir.');
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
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

      {successMessage && (
        <div
          role="status"
          className="rounded-lg border border-[#222222]/20 bg-[#f7f7f7] px-4 py-3 text-sm font-medium text-[#222222]"
        >
          {successMessage}
        </div>
      )}

      <form onSubmit={handleSaveProduct} className="space-y-6">
        <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
          <h2 className="text-base font-semibold text-[#222222]">Informações Básicas</h2>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label htmlFor="edit-title" className="block text-xs font-semibold text-[#6a6a6a]">
                Título
              </label>
              <input
                id="edit-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field-compact mt-1"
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
                className="input-field-compact mt-1"
              >
                <option value="DRAFT">Rascunho</option>
                <option value="ACTIVE">Ativo</option>
                <option value="ARCHIVED">Arquivado</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="edit-category" className="block text-xs font-semibold text-[#6a6a6a]">
              Categoria
            </label>
            <select
              id="edit-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="input-field-compact mt-1 md:w-1/2"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="edit-desc" className="block text-xs font-semibold text-[#6a6a6a]">
              Descrição
            </label>
            <textarea
              id="edit-desc"
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field-compact mt-1 min-h-24 py-2"
            />
          </div>
        </section>

        <ProductImagesEditor
          images={defaultImages}
          onChange={setDefaultImages}
          title="Imagens Padrão do Produto"
          description="Adicione novas imagens (upload ou URL), altere a principal ou remova imagens antigas."
        />

        <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
          <h2 className="text-base font-semibold text-[#222222]">Preços &amp; Dimensões das Variantes</h2>
          <div className="space-y-3">
            {variants.map((row, idx) => (
              <div
                key={row.id}
                className="space-y-3 rounded-xl border border-[#ebebeb] bg-[#f7f7f7] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#222222]">{row.label}</p>
                    <p className="text-xs text-[#6a6a6a]">SKU: {row.sku}</p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#222222]">
                    <input
                      type="checkbox"
                      checked={row.isActive}
                      onChange={(e) => updateVariantRow(idx, { isActive: e.target.checked })}
                    />
                    Variante ativa
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6a6a6a]">
                      Preço (R$)
                    </label>
                    <input
                      type="text"
                      required
                      value={row.priceReais}
                      onChange={(e) => updateVariantRow(idx, { priceReais: e.target.value })}
                      className="input-field-compact mt-1 bg-[#ffffff] text-xs"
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
                      className="input-field-compact mt-1 bg-[#ffffff] text-xs"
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
                      className="input-field-compact mt-1 bg-[#ffffff] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6a6a6a]">
                      Altura (cm)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={row.heightCm}
                      onChange={(e) => updateVariantRow(idx, { heightCm: e.target.value })}
                      className="input-field-compact mt-1 bg-[#ffffff] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6a6a6a]">
                      Largura (cm)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={row.widthCm}
                      onChange={(e) => updateVariantRow(idx, { widthCm: e.target.value })}
                      className="input-field-compact mt-1 bg-[#ffffff] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6a6a6a]">
                      Comp. (cm)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={row.lengthCm}
                      onChange={(e) => updateVariantRow(idx, { lengthCm: e.target.value })}
                      className="input-field-compact mt-1 bg-[#ffffff] text-xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Salvando alterações...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>

      {/* Ajuste de Estoque por Variante */}
      <section className="space-y-4 rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-5">
        <div>
          <h2 className="text-base font-semibold text-[#222222]">Ajuste Manual de Estoque</h2>
          <p className="text-xs text-[#6a6a6a]">
            Registre entradas (+N) ou saídas (-N) com motivo obrigatório para auditoria.
          </p>
        </div>

        <div className="space-y-3">
          {variants.map((row) => {
            const stock = stockByVariant[row.id] ?? { availableQuantity: 0, reservedQuantity: 0 };
            const isBusy = adjustingVariantId === row.id;
            return (
              <div
                key={`stock-${row.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ebebeb] p-3"
              >
                <div className="min-w-44">
                  <p className="text-sm font-medium text-[#222222]">{row.label}</p>
                  <p className="text-xs text-[#6a6a6a]">
                    SKU: {row.sku} • Disponível:{' '}
                    <strong className="text-[#222222]">{stock.availableQuantity}</strong> •
                    Reservado: {stock.reservedQuantity}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    value={stockDeltaByVariant[row.id] ?? ''}
                    onChange={(e) =>
                      setStockDeltaByVariant((prev) => ({ ...prev, [row.id]: e.target.value }))
                    }
                    placeholder="Delta (ex: +10 ou -2)"
                    aria-label={`Ajuste de quantidade para ${row.sku}`}
                    className="input-field-compact w-36 text-xs"
                  />
                  <input
                    type="text"
                    value={stockReasonByVariant[row.id] ?? ''}
                    onChange={(e) =>
                      setStockReasonByVariant((prev) => ({ ...prev, [row.id]: e.target.value }))
                    }
                    placeholder="Motivo (ex: Reposição)"
                    aria-label={`Motivo do ajuste para ${row.sku}`}
                    className="input-field-compact w-56 text-xs"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAdjustStock(row.id)}
                    className="btn-secondary-sm"
                  >
                    {isBusy ? 'Ajustando...' : 'Aplicar Ajuste'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Zona de Perigo */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-[#c13515]/30 bg-[#fff5f5] p-5">
        <div>
          <h2 className="text-base font-semibold text-[#c13515]">Excluir Produto</h2>
          <p className="text-xs text-[#6a6a6a]">
            Remove permanentemente o produto, variantes e imagens associadas. Produtos com reservas ativas devem ser arquivados.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmDeleteOpen(true)}
          className="rounded-lg bg-[#c13515] px-4 py-2 text-xs font-semibold text-[#ffffff] transition hover:bg-[#b32505]"
        >
          Excluir Produto
        </button>
      </section>

      {confirmDeleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-[14px] border border-[#dddddd] bg-[#ffffff] p-6 shadow-float">
            <h3 id="delete-confirm-title" className="text-lg font-semibold text-[#222222]">
              Confirmar exclusão
            </h3>
            <p className="mt-2 text-sm text-[#6a6a6a]">
              Tem certeza que deseja excluir permanentemente{' '}
              <strong className="text-[#222222]">{product.title}</strong>? Essa ação não pode ser
              desfeita.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="btn-secondary-sm"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteProduct}
                className="rounded-lg bg-[#c13515] px-4 py-2 text-xs font-semibold text-[#ffffff] transition hover:bg-[#b32505] disabled:opacity-60"
              >
                {deleting ? 'Excluindo...' : 'Sim, excluir produto'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
